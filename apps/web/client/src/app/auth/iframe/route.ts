import { createClient } from '@/utils/supabase/server';
import { NextResponse } from 'next/server';

/**
 * Iframe auth passthrough endpoint.
 * Called by the parent CRM app (referralxperts.axiacrm.com) to authenticate
 * users directly into the app builder without requiring a separate login.
 *
 * Query params:
 *   - email: user's email from the CRM session
 *   - name: user's display name
 *   - token: optional Supabase access token from the parent
 *   - source: should be 'globalcrm'
 *   - redirect: optional path to redirect to after auth
 */
export async function GET(request: Request) {
    const { searchParams, origin } = new URL(request.url);
    const email = searchParams.get('email');
    const name = searchParams.get('name');
    const token = searchParams.get('token');
    const source = searchParams.get('source');
    const redirectTo = searchParams.get('redirect') ?? '/';

    // Only allow from known CRM source
    if (source !== 'globalcrm') {
        return NextResponse.redirect(`${origin}/login`);
    }

    // If a Supabase token is provided, set the session directly
    if (token) {
        const supabase = await createClient();
        const { error } = await supabase.auth.setSession({
            access_token: token,
            refresh_token: '',
        });

        if (!error) {
            return NextResponse.redirect(`${origin}${redirectTo}`);
        }
    }

    // Store CRM user info in a cookie for the app to read
    const response = NextResponse.redirect(`${origin}${redirectTo}`);

    if (email) {
        response.cookies.set('crm_user_email', email, {
            httpOnly: false,
            secure: true,
            sameSite: 'none',
            maxAge: 60 * 60 * 24, // 24 hours
            path: '/',
        });
    }

    if (name) {
        response.cookies.set('crm_user_name', name, {
            httpOnly: false,
            secure: true,
            sameSite: 'none',
            maxAge: 60 * 60 * 24,
            path: '/',
        });
    }

    response.cookies.set('crm_source', 'globalcrm', {
        httpOnly: false,
        secure: true,
        sameSite: 'none',
        maxAge: 60 * 60 * 24,
        path: '/',
    });

    return response;
}
