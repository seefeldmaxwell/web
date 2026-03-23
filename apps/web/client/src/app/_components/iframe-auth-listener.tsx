'use client';

import { useEffect } from 'react';
import { createClient } from '@/utils/supabase/client';

const ALLOWED_ORIGINS = [
    'https://referralxperts.axiacrm.com',
    'https://axiacrm.com',
    'http://localhost:3000',
];

interface CRMAuthMessage {
    type: 'crm-auth';
    email: string;
    name: string;
    token?: string;
}

/**
 * Listens for postMessage events from the parent CRM iframe.
 * When the parent sends auth credentials, this component
 * stores them and optionally sets a Supabase session.
 */
export function IframeAuthListener() {
    useEffect(() => {
        function handleMessage(event: MessageEvent) {
            if (!ALLOWED_ORIGINS.includes(event.origin)) return;

            const data = event.data as CRMAuthMessage;
            if (data?.type !== 'crm-auth') return;

            // Store CRM user info
            if (data.email) {
                document.cookie = `crm_user_email=${encodeURIComponent(data.email)}; path=/; secure; samesite=none; max-age=86400`;
            }
            if (data.name) {
                document.cookie = `crm_user_name=${encodeURIComponent(data.name)}; path=/; secure; samesite=none; max-age=86400`;
            }
            document.cookie = `crm_source=globalcrm; path=/; secure; samesite=none; max-age=86400`;

            // If a Supabase token is provided, set the session
            if (data.token) {
                const supabase = createClient();
                supabase.auth.setSession({
                    access_token: data.token,
                    refresh_token: '',
                }).then(({ error }) => {
                    if (error) {
                        console.error('Failed to set session from CRM token:', error);
                    } else {
                        window.location.reload();
                    }
                });
            }

            // Acknowledge receipt to parent
            event.source?.postMessage({ type: 'crm-auth-ack', status: 'ok' }, { targetOrigin: event.origin });
        }

        window.addEventListener('message', handleMessage);
        return () => window.removeEventListener('message', handleMessage);
    }, []);

    return null;
}
