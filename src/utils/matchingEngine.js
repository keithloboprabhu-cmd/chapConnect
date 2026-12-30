import { selectAll, supabase, usingSupabase } from './supabaseClient';

import { rankByAffinity, explainMatch } from './affinityEngine';
import { BLOCKS, VECTOR_SIZE } from './affinityTaxonomy';

async function findAIBestMatch(userProfile, mentors) {
  const excludedIds = userProfile.excludedIds || [];
  const userLowerName = (userProfile.name || '').trim().toLowerCase();

  // Filter candidates just like we do locally
  const candidates = mentors.filter(mentor => {
    if (userLowerName && mentor.name && mentor.name.trim().toLowerCase() === userLowerName) {
      return false;
    }
    if (excludedIds.includes(mentor.id)) {
      return false;
    }
    return true;
  });

  if (candidates.length === 0) return null;

  // Prepare a smaller prompt representation of candidates to save tokens
  // No names, emails or contact details go to the AI provider: it picks by id.
  const formattedCandidates = candidates.map(c => ({
    id: c.id,
    college: c.college,
    major: c.major || c.education,
    career: c.career || c.role || c.current_position,
    company: c.company,
    highSchoolActivities: c.highSchoolActivities || c.high_school_activities || c.activities,
    location: c.location,
    skills: c.skills,
    match_count: c.match_count || 0
  }));

  const studentProfile = {
    gradYear: userProfile.gradYear || userProfile.grad_year,
    targetColleges: userProfile.targetColleges || userProfile.college,
    targetCareers: userProfile.targetCareers || userProfile.career,
    targetMajors: userProfile.targetMajors || userProfile.major,
    activities: userProfile.activities || userProfile.high_school_activities,
    favoriteClasses: userProfile.classes || userProfile.favorite_classes,
    location: userProfile.location
  };

  const systemPrompt = `You are the matching brain of an alumni mentoring platform for Westlake High School (WHS) students.
Your job is to find the absolute best mentor from a list of candidates for a given student profile.

CRITICAL BRANDING RULES:
- NEVER include the words "ChapConnect" or "Chap" in the output (including commonThreads). Instead, use generic descriptions like "alumni network", "mentorship community", or "alumni connection".

CRITICAL INSTRUCTIONS FOR AI HOLISTIC MATCHING & INTERSECTIONAL DOMAIN REASONING:
1. HOLISTIC FACTOR EVALUATION: Evaluate candidate mentors highly holistically across ALL available student data points including target majors, high school clubs/sports, favorite classes, target careers, and geographical location. Do NOT ignore any factor.
2. ACADEMIC & DISCIPLINARY SYNERGY: Prioritize matching the student with a mentor who studied the student's target majors or related fields (highest priority!).
3. CLASS & CLUB INTERSECTION (THE FLAVOR TEST): Go beyond surface-level major matching. Analyze the intersection of WHS classes, clubs, and target majors to discover the student's unique domain "flavor" or sub-discipline leaning.
   - SPECIFIC INTERSECT EXAMPLE (CRITICAL): If a student has biological sciences (e.g. Biology, Biomedical Engineering) as their target majors BUT also has a technical/quantitative club (e.g. Computer Science Club, Robotics, Math Club) and a technical/quantitative favorite class (e.g. Calculus BC, AP Computer Science, Physics C) as their favorite class, you MUST lean heavily into matching them with a technical/computational profile (e.g. computational biology, bioinformatics, software-driven medical devices, technical engineering) rather than a traditional pre-med, clinical medicine, or doctor profile.
   - Apply this high-fidelity intersectional reasoning across all combinations (e.g., Business majors with speech/debate background lean towards consulting/strategy over finance/quantitative analysis).
4. UNIVERSITY ALIGNMENT: Give secondary weight to matching the student with a mentor who attended one of the student's target colleges.

Evaluate candidates based on:
1. Holistic Academic & Major Synergy (highest weight, matching domain sub-specialties)
2. Class & Club Interdisciplinary Synergy (intersections of WHS classes, clubs, and target majors matched to mentor's actual field and background)
3. Target University System Match (secondary weight)
4. Career & Location Alignment

Output your decision strictly as a JSON object with this exact structure:
{
  "mentorId": "the ID of the selected mentor",
  "holisticAssessment": "One or two plain sentences (under 30 words) saying what this student and this mentor have in common: colleges, majors, classes, clubs or career. No praise words such as perfect, amazing or inspiring.",
  "personalizedSnippet": "A personalized 1-2 sentence statement (under 30 words) connecting the student's specific academic goals, favorite classes, or high school activities directly to the mentor's specific college, company, or current career role. Write it the way a high school student would, plainly and without praise words. (e.g. 'I want to study biomedical engineering, so I wanted to ask how you went from Stanford to working on medical devices at Google.')",
  "commonThreads": [
    "A bullet point explaining the primary match alignment (e.g., 'Target University: Aligned with your target school, Stanford University')",
    "A bullet point specifically highlighting the class/club intersection reasoning (e.g., 'Interdisciplinary Tech: Connected your CS Club and Calculus BC interests to your mentor\\'s software-driven bioengineering research')"
  ]
}

Return ONLY this JSON object and nothing else. Do NOT wrap in \`\`\`json block.`;

  const userPrompt = `Student Profile:
${JSON.stringify(studentProfile, null, 2)}

Candidate Mentors:
${JSON.stringify(formattedCandidates, null, 2)}`;

  // Sent through our own server (api/match.js), which holds the Gemini key and
  // checks that the caller is signed in. The key is never in the browser.
  const { data: { session } } = await supabase.auth.getSession();
  // The server only serves Google-signed-in members; others use the algorithm.
  if (!session?.access_token || session.user?.is_anonymous) return null;
  
  const controller = new AbortController();
  const timeoutLimit = userProfile.forceNoTimeout ? 300000 : 150000; // 5 mins if no timeout vs 150s
  const timeoutId = setTimeout(() => {
    console.warn(`matchingEngine: Gemini API request exceeded ${timeoutLimit/1000}s, aborting connection...`);
    controller.abort();
  }, timeoutLimit);

  let response;
  try {
    console.log("matchingEngine: Sending fetch request to Gemini AI...");
    console.time("⏰ gemini_api_fetch_call");
    response = await fetch('/api/match', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.access_token}`,
      },
      signal: controller.signal,
      body: JSON.stringify({ prompt: `${systemPrompt}\n\n${userPrompt}` }),
    });
    console.timeEnd("⏰ gemini_api_fetch_call");
    clearTimeout(timeoutId);
  } catch (err) {
    console.timeEnd("⏰ gemini_api_fetch_call");
    clearTimeout(timeoutId);
    throw new Error(`Gemini API connection failed or timed out: ${err.message}`);
  }

  if (!response.ok) {
    throw new Error(`Gemini API returned status ${response.status}`);
  }

  const result = await response.json();
  const text = result.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) {
    throw new Error("Empty response from Gemini API");
  }

  let cleanText = text.trim();
  if (cleanText.startsWith('```')) {
    // Remove markdown code block fences if present (e.g. ```json ... ```)
    cleanText = cleanText.replace(/^```json\s*/i, '').replace(/```\s*$/, '').trim();
  }

  const parsed = JSON.parse(cleanText);
  const selectedMentor = candidates.find(c => String(c.id) === String(parsed.mentorId));
  
  if (!selectedMentor) {
    throw new Error(`Gemini selected mentorId ${parsed.mentorId} which was not in candidate list.`);
  }

  return {
    mentor: selectedMentor,
    holisticAssessment: parsed.holisticAssessment || '',
    commonThreads: parsed.commonThreads || [],
    outreachMessage: generateOutreachMessage(userProfile, selectedMentor, parsed.commonThreads, parsed.personalizedSnippet),
    isAIPowered: true
  };
}

export async function findBestMatch(userProfile) {
  console.log("matchingEngine: Fetching candidates from Supabase...");
  console.time("⏰ supabase_fetch_all_mentors");
  // Fetch all mentors from Supabase
  // Named columns only: the database refuses the rest (security_2_lockdown.sql).
  const { data: mentors, error } = await selectAll('mentors',
    'id, name, grad_year, college, education, first_grad_education, second_grad_education, current_position, location, role, match_count');
  console.timeEnd("⏰ supabase_fetch_all_mentors");

  if (error) {
    console.error("Error fetching mentors:", error);
    return null;
  }

  if (!mentors || mentors.length === 0) {
    return null;
  }

  // If local algorithm matchmaking is explicitly requested, bypass Gemini AI matching entirely!
  if (userProfile.matchType === 'algo') {
    console.log("matchingEngine: Local algorithm match type requested. Bypassing Gemini AI.");
  } else {
    // 1. Check if Gemini API key exists, if so try AI matchmaking first
    // VITE_AI_MATCHING=on turns the AI matcher on. It's a switch, not a
    // secret: the Gemini key itself is GEMINI_API_KEY on the server.
    const aiOn = import.meta.env.VITE_AI_MATCHING === 'on' && usingSupabase;
    if (aiOn) {
      try {
        console.log("matchingEngine: AI matching on, asking the server...");
        const aiResult = await findAIBestMatch(userProfile, mentors);
        if (aiResult) {
          console.log("matchingEngine: Gemini AI successfully matched with mentor:", aiResult.mentor.name);
          return aiResult;
        }
      } catch (aiErr) {
        console.error("matchingEngine: Gemini AI matching failed/errored.", aiErr);
        if (userProfile.matchType === 'ai') {
          // If the user explicitly requested AI match, throw the error so the UI shows the failure instead of silently falling back!
          throw new Error(`Gemini AI Matching failed: ${aiErr.message}`);
        }
      }
    } else {
      // Off: fall through to the algorithmic matcher below.
      console.warn("matchingEngine: AI matching is off (VITE_AI_MATCHING); using the algorithmic matcher.");
    }
  }




  // ------------------------------------------------------------------
  // LOCAL PATH — 24D one-hot vectorisation + weighted cosine proximity.
  // This is the production matcher: no API key, no quota, no network hop,
  // and a score that can be recomputed and audited offline.
  // ------------------------------------------------------------------
  console.time("⏰ cosine_affinity_pass");
  const { ranked, seniorVector, seniorSlots, scored } = rankByAffinity(userProfile, mentors, {
    excludedIds: userProfile.excludedIds || [],
    limit: 3,
  });
  console.timeEnd("⏰ cosine_affinity_pass");
  console.log(`matchingEngine: scored ${scored} alumni across ${VECTOR_SIZE} dimensions.`);

  if (!ranked.length) {
    console.warn("matchingEngine: every candidate was filtered out (self-match or already matched).");
    return null;
  }

  const best = ranked[0];
  const commonThreads = explainMatch(best, best.mentor);

  console.log(
    "matchingEngine: top 3 by weighted cosine —",
    ranked.map((r) => `${r.mentor.name} ${r.score}`).join(", ")
  );

  return {
    mentor: best.mentor,
    commonThreads,
    outreachMessage: generateOutreachMessage(userProfile, best.mentor, commonThreads),
    // Full geometric report. The UI renders the headline match today; the
    // runners-up and per-block breakdown are here for the dashboard and for
    // anyone auditing why a given pairing was made.
    affinity: {
      similarity: best.similarity,
      score: best.score,
      cosine: best.cosine,
      // Do not present `score` as a match strength when provisional — too
      // little of the model was populated for the number to mean anything.
      confidence: best.confidence,
      provisional: best.provisional,
      coverage: best.coverage,
      blocks: best.blocks,
      loadPenalty: best.loadPenalty,
      seniorVector,
      seniorSlots,
      alumVector: best.alumVector,
      alumSlots: best.alumSlots,
      weights: BLOCKS.map((b) => ({ key: b.key, label: b.label, weight: b.weight })),
    },
    topMatches: ranked.map((r) => ({
      mentor: r.mentor,
      score: r.score,
      similarity: r.similarity,
      confidence: r.confidence,
      provisional: r.provisional,
      blocks: r.blocks,
      commonThreads: explainMatch(r, r.mentor),
    })),
  };
}

function generateOutreachMessage(userProfile, mentor, commonThreads, personalizedSnippet) {
  const mentorFirstName = mentor.name ? mentor.name.split(' ')[0] : 'there';
  const studentFirstName = userProfile.name ? userProfile.name.split(' ')[0] : 'a Chap';
  const studentFullName = userProfile.name || 'A fellow Chap';
  const gradYearVal = userProfile.gradYear || userProfile.grad_year || '';

  const parseArray = (str) => {
    if (Array.isArray(str)) return str.filter(s => typeof s === 'string' && s.trim() !== '');
    if (typeof str === 'string') return str.split(',').map(s => s.trim()).filter(s => s.trim() !== '');
    return [];
  };

  const activities = parseArray(userProfile.activities || userProfile.high_school_activities);
  const sharedCollege = mentor.college || '';
  const major = parseArray(userProfile.targetMajors || userProfile.major)[0] || '';

  const flowType = userProfile.flow_type || userProfile.flow || 'student';
  const isStudent = flowType === 'student';
  const currentCollege = userProfile.college || '';
  const classOf = gradYearVal ? ` (class of ${gradYearVal})` : '';

  // Who's writing, in one sentence. Only facts the profile has.
  let introText = `I'm ${studentFirstName}, a Westlake student${classOf}`;
  if (isStudent && activities.length) introText += ` in ${activities.slice(0, 2).join(' and ')}`;
  if (!isStudent) {
    const working = flowType === 'post_schooling' || flowType === 'established' || userProfile.company;
    introText = `I'm ${studentFirstName}, a Westlake grad${classOf}`;
    if (working && userProfile.career) introText += ` working as ${/^[aeiou]/i.test(userProfile.career) ? 'an' : 'a'} ${userProfile.career}`;
    else if (!working && currentCollege) introText += ` at ${currentCollege}${major ? `, studying ${major}` : ''}`;
  }
  introText += '.';

  // Why this person: the college or field they share, said plainly.
  let defaultSnippet = 'I found you on ChapConnect and wanted to ask about your path.';
  if (isStudent && sharedCollege) {
    defaultSnippet = `${sharedCollege} is on my list${major ? `, and I'm thinking about studying ${major}` : ''}, so I wanted to ask about your time there.`;
  } else if (!isStudent) {
    const mentorField = mentor.career || mentor.role || mentor.industry || '';
    if (currentCollege && sharedCollege && currentCollege.toLowerCase().trim() === sharedCollege.toLowerCase().trim()) {
      defaultSnippet = `We both went to ${sharedCollege}, and I wanted to say hello.`;
    } else if (mentorField) {
      defaultSnippet = `I saw you work in ${mentorField} and wanted to ask how you got into it.`;
    }
  }

  const askText = isStudent
    ? 'Would you have 15 minutes for a call, or a few lines over email? I\'d like to hear how you got from Westlake to where you are now.'
    : 'Would you have 15 minutes for a call sometime in the next couple of weeks?';

  const snippetToUse = personalizedSnippet || defaultSnippet;

  return `Hi ${mentorFirstName},\n\n${introText} ${snippetToUse}\n\n${askText}\n\nThanks,\n${studentFullName}`;
}
