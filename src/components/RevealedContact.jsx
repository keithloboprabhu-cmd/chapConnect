import { useEffect, useState } from 'react';
import { supabase, usingSupabase } from '../utils/supabaseClient';

// A member's contact details, shown only once they're allowed: after a reply
// or an agreed connection. With the real database the server decides
// (contact_for in supabase/security_1_functions.sql) and the app never holds
// anyone's email beforehand. Offline, the local copy is used.
export default function RevealedContact({ targetId, fn = 'contact_for', args, fallback = '', children }) {
  const [contact, setContact] = useState(usingSupabase ? null : fallback || null);
  const [state, setState] = useState(usingSupabase ? 'loading' : 'ready');

  useEffect(() => {
    const params = args || (targetId ? { target: String(targetId) } : null);
    if (!usingSupabase || !params) return undefined;
    let live = true;
    supabase.rpc(fn, params).then(({ data, error }) => {
      if (!live) return;
      if (error || !data) { setState('hidden'); return; }
      setContact(data.contactInfo && data.contactPlatform && data.contactPlatform !== 'Email'
        ? `${data.contactInfo} (${data.contactPlatform})`
        : data.email || data.contactInfo || null);
      setState('ready');
    });
    return () => { live = false; };
    // args is a fresh object each render; its JSON is the real dependency.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [targetId, fn, JSON.stringify(args)]);

  return children({ contact, loading: state === 'loading' });
}
