import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { chromium } from 'playwright';
import { createDatabase } from '../backend/src/db.ts';
import { createApp } from '../backend/src/app.ts';
import type { OtpSender } from '../backend/src/otpService.ts';

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

async function runE2E() {
  const capturedOtps: string[] = [];
  const otpSender: OtpSender = {
    isConfigured: () => true,
    async sendOtp({ code }) {
      capturedOtps.push(code);
    },
  };

  const db = createDatabase(':memory:');
  const app = createApp(db, {
    serveStatic: true,
    otpSender,
    googleOAuthVerifier: async (code) => {
      if (code === 'e2e_google_fail') {
        throw new Error('oauth_failed');
      }
      return {
        sub: 'e2e-google-sub-999',
        email: 'e2e.google@example.com',
        name: 'GoogleE2E',
        emailVerified: true,
      };
    },
  });

  const server = await new Promise<ReturnType<typeof app.listen>>((resolve) => {
    const s = app.listen(0, () => resolve(s));
  });
  const port = (server.address() as AddressInfo).port;
  const baseUrl = `http://127.0.0.1:${port}`;
  console.log(`E2E test server started on ${baseUrl}`);

  const browser = await chromium.launch({
    executablePath: CHROME_PATH,
    headless: true,
  });

  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  let allowExpected400 = false;

  try {
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
    });
    const page = await context.newPage();

    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        const text = msg.text();
        if (allowExpected400 && text.includes('400 (Bad Request)')) {
          return;
        }
        consoleErrors.push(text);
      }
    });
    page.on('pageerror', (err) => {
      pageErrors.push(err.message);
    });

    const assertNoEmDashOrOverflow = async (label: string) => {
      const check = await page.evaluate(() => {
        const text = document.body.innerText;
        const hasEmDash = text.includes('\u2014');
        const overflow = document.documentElement.scrollWidth > window.innerWidth;
        return {
          hasEmDash,
          overflow,
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
        };
      });
      assert.equal(check.hasEmDash, false, `Em dash detected on ${label}`);
      assert.equal(
        check.overflow,
        false,
        `Horizontal overflow on ${label}: ${check.scrollWidth} > ${check.innerWidth}`,
      );
    };

    // 1. Splash screen -> auto redirect to /auth + Auth UI checks
    await page.goto(baseUrl, { waitUntil: 'networkidle' });
    await page.waitForSelector('text=Play Smart. Stay Safe.');
    await page.waitForURL('**/auth', { timeout: 6000 });
    await page.waitForSelector('h1:has-text("Welcome to CyberQuest")');
    await page.waitForSelector('text=Choose your learning path and continue your cybersecurity journey.');
    await page.waitForSelector('button[role="radio"]:has-text("Student")');
    await page.waitForSelector('button[role="radio"]:has-text("Staff")');
    await page.waitForSelector('button[role="radio"]:has-text("General Public")');
    await page.waitForSelector('button:has-text("Continue with Google")');
    await assertNoEmDashOrOverflow('Auth Page');
    console.log('1. Splash ("Play Smart. Stay Safe.") -> Auth Welcome + 3 User Types passed');

    // 2. Privacy & Terms pages
    await page.click('a[href="/privacy"]');
    await page.waitForSelector('h1:has-text("Privacy Policy")');
    await assertNoEmDashOrOverflow('Privacy Policy');

    await page.goto(`${baseUrl}/terms`, { waitUntil: 'networkidle' });
    await page.waitForSelector('h1:has-text("Terms and Conditions")');
    await assertNoEmDashOrOverflow('Terms and Conditions');

    // 3. Continue as Guest
    await page.goto(`${baseUrl}/auth`, { waitUntil: 'networkidle' });
    await page.click('button:has-text("Continue as a Guest")');
    await page.waitForURL('**/dashboard');
    await page.waitForSelector('text=CyberQuest Simulation Library');
    await assertNoEmDashOrOverflow('Guest Dashboard');
    console.log('2. Privacy, Terms & Guest Mode Dashboard passed');

    // 4. Play GAME 1: Scam Spotter (6 rounds)
    await page.goto(`${baseUrl}/play/scam-spotter`, { waitUntil: 'networkidle' });
    await page.click('button:has-text("Start Challenge")');
    const scamExpected = [
      { cls: 'Fraudulent', flags: ['Suspicious sender', 'Unusual link', 'Request for OTP or password', 'Urgent or threatening language'] },
      { cls: 'Fraudulent', flags: ['Suspicious sender', 'Unexpected request for money', 'Unusual link', 'Urgent or threatening language'] },
      { cls: 'Safe', flags: ['No threat indicators (Legitimate)'] },
      { cls: 'Fraudulent', flags: ['Unexpected request for money', 'Move to unfamiliar platform', 'Urgent or threatening language'] },
      { cls: 'Suspicious', flags: ['Suspicious sender', 'Unusual link', 'Unexpected attachment', 'Urgent or threatening language'] },
      { cls: 'Fraudulent', flags: ['Suspicious sender', 'Request for OTP or password', 'Urgent or threatening language'] },
    ];
    for (let i = 0; i < scamExpected.length; i += 1) {
      if (i === 0) {
        await page.click('button:has-text("Inspect Sender Headers")');
        await page.waitForSelector('text=Reply-To:');
        await page.click('button:has-text("Inspect Simulated Link")');
        await page.waitForSelector('text=Destination Preview');
      }
      await page.click(`button:has-text("${scamExpected[i].cls}")`);
      for (const flag of scamExpected[i].flags) {
        await page.click(`button:has-text("${flag}")`);
      }
      await page.click('button:has-text("Submit Forensic Assessment")');
      await page.waitForSelector('text=Cybersecurity Principle');
      if (i < scamExpected.length - 1) {
        await page.click('button:has-text("Next Message")');
      } else {
        await page.click('button:has-text("View Final Results")');
      }
    }
    await page.waitForSelector('text=Scam Spotter Results');
    await page.waitForSelector('text=Phishing Pro');
    console.log('3. Scam Spotter (all 6 rounds + Phishing Pro badge) passed');

    // 5. Play GAME 2: Password Forge via Next Mission button
    await page.click('button:has-text("Next Mission: Password Forge")');
    await page.waitForSelector('h2:has-text("Password Forge")');
    await page.click('button:has-text("Start Challenge")');
    await page.waitForSelector('text=Challenge 1: Interactive Password Forge');
    await page.fill('#sim-pw-input', 'harbor-maple-lantern-82!');
    await page.click('button:has-text("Test & Forge Credential")');
    await page.click('button:has-text("Continue to Next Challenge")');

    const pwChoices = [
      'cedar-lantern-orbit-74!',
      'Reputable encrypted Password Manager',
      'Change the password on PixelMarket AND on email',
      'Authenticator App (TOTP) or Hardware Passkey',
    ];
    for (let i = 0; i < pwChoices.length; i += 1) {
      await page.click(`button:has-text("${pwChoices[i]}")`);
      await page.click('button:has-text("Lock In Security Choice")');
      if (i < pwChoices.length - 1) {
        await page.click('button:has-text("Continue to Next Challenge")');
      } else {
        await page.click('button:has-text("Finish Password Forge")');
      }
    }
    await page.waitForSelector('text=Password Forge Results');
    console.log('4. Password Forge (all 5 challenges) passed');

    // 6. Play GAME 3: Wi-Fi Detective
    await page.click('button:has-text("Next Mission: Wi-Fi Detective")');
    await page.click('button:has-text("Start Challenge")');
    const wifiChoices = [
      'Connect to MetroAir_Guest_WPA2',
      'Disconnect immediately and switch to your personal Mobile Hotspot',
      'Disconnect from public Wi-Fi and use your Personal Mobile Hotspot',
      'Decline installation, disconnect, and forget the network',
      'Disable Auto-Join Open Networks',
      'Stop immediately, verify the official HTTPS site over mobile data',
    ];
    for (let i = 0; i < wifiChoices.length; i += 1) {
      if (i === 4) {
        await page.click('button:has-text("Block Auto-Join on Open Public Networks")');
        await page.click('button:has-text("Enable Private Wi-Fi Address")');
        await page.click('button:has-text("Restrict Nearby File Sharing")');
      }
      await page.click(`button:has-text("${wifiChoices[i]}")`);
      await page.click('button:has-text("Execute Network Decision")');
      if (i < wifiChoices.length - 1) {
        await page.click('button:has-text("Next Location")');
      } else {
        await page.click('button:has-text("View Final Results")');
      }
    }
    await page.waitForSelector('text=Wi-Fi Detective Results');
    console.log('5. Wi-Fi Detective (all 6 scenarios) passed');

    // 7. Play GAME 4: Privacy Protector
    await page.click('button:has-text("Next Mission: Privacy Protector")');
    await page.click('button:has-text("Start Challenge")');
    const privChoices = [
      'Do not post boarding pass barcodes or booking codes online',
      'Disable live location pins near home',
      'Keep personal IDs, badges, and documents off social media entirely',
      'Refuse to share codes or personal details',
      'Verify directly with the real Samira',
    ];
    for (const label of privChoices) {
      await page.click(`button:has-text("${label}")`);
      await page.click('button:has-text("Apply Privacy Decision")');
      await page.click('button:has-text("Continue to Next Item")');
    }
    // Challenge 6: toggle all 5 profile controls
    await page.click('button:has-text("Phone Number & Email Visibility")');
    await page.click('button:has-text("Automatic Post Location Tagging")');
    await page.click('button:has-text("Followers / Friends List Visibility")');
    await page.click('button:has-text("External Search Engine Indexing")');
    await page.click('button:has-text("Photo & Post Tag Review")');
    await page.click('button:has-text("Apply Profile Privacy Hardening")');
    await page.click('button:has-text("View Privacy Protector Results")');
    await page.waitForSelector('text=Privacy Protector Results');
    console.log('6. Privacy Protector (5 feed + profile lock-down) passed');

    // 8. Play GAME 5: Lost Device Mission
    await page.click('button:has-text("Next Mission: Lost Device Mission")');
    await page.click('button:has-text("Start Challenge")');
    const lostChoices = [
      'Borrow a trusted friend device',
      'Confirm Remote Lost Mode lock',
      'Change your primary email and social passwords',
      'Contact your mobile carrier to suspend the SIM line',
      'Contact your banks / card providers to suspend wallet tokens',
      'File an official lost/stolen device report',
    ];
    for (let i = 0; i < lostChoices.length; i += 1) {
      await page.click(`button:has-text("${lostChoices[i]}")`);
      await page.click('button:has-text("Execute Recovery Action")');
      if (i < lostChoices.length - 1) {
        await page.click('button:has-text("Proceed to Next Incident Node")');
      } else {
        await page.click('button:has-text("Complete Recovery Mission")');
      }
    }
    await page.waitForSelector('text=Lost Device Mission Results');
    console.log('7. Lost Device Mission (all 6 nodes) passed');

    // 9. Play GAME 6: Cyber Detective
    await page.click('button:has-text("Next Mission: Cyber Detective")');
    await page.click('button:has-text("Start Challenge")');
    const detStages = [
      {
        clues: ['Lookalike Sender Domain', 'SPF Authentication Failed'],
        opt: 'Confirmed credential phishing via spoofed domain',
      },
      {
        clues: ['Password Reuse Across Work', 'Missing Phishing-Resistant MFA'],
        opt: 'Revoke active sessions, set unique passwords on EVERY reused account',
      },
      {
        clues: ['Evil Twin Open Hotspot', 'Malicious Root Profile'],
        opt: 'Delete NetCert_Helper profile, forget NovaCafe_Free_5G',
      },
      {
        clues: ['Exposed Employee Badge', 'Security Question Hint'],
        opt: 'Delete the photo immediately, rotate the exposed guest Wi-Fi key',
      },
      {
        clues: ['Active Corporate Sessions on Missing Hardware'],
        opt: 'Trigger remote Lost Mode/Wipe via IT portal',
      },
    ];
    for (let i = 0; i < detStages.length; i += 1) {
      for (const c of detStages[i].clues) {
        await page.click(`button:has-text("${c}")`);
      }
      await page.click(`button:has-text("${detStages[i].opt}")`);
      await page.click('button:has-text("Log Stage Resolution")');
      if (i < detStages.length - 1) {
        await page.click('button:has-text("Reveal Next Investigation Stage")');
      } else {
        await page.click('button:has-text("Generate Final Investigation Report")');
      }
    }
    await page.waitForSelector('text=Final Investigation Report');
    await page.click('button:has-text("Submit Final Report & Claim Rewards")');
    await page.waitForSelector('text=Cyber Detective Results');
    console.log('8. Cyber Detective (5 stages + Evidence Locker + Final Report) passed');

    // 10. Convert Guest Session via Mobile OTP (+91 India) -> Required Profile Setup -> Onboarding -> Logout & Re-login Persistence
    await page.click('button:has-text("Save Guest Progress")');
    await page.waitForURL('**/auth?mode=signup&migrate=1');
    await page.click('button[role="radio"]:has-text("Staff")');
    const selectedCountry = await page.inputValue('#auth-country-code');
    assert.equal(selectedCountry, '+91', 'Country code should default to India (+91)');

    await page.fill('#auth-mobile-number', '9876501234');
    await page.click('button[type="submit"]:has-text("Send OTP")');
    await page.waitForSelector('#auth-mobile-otp');
    assert.ok(capturedOtps.length >= 1, 'OTP should have been sent to SMS transport');

    // Wrong OTP check (deliberate 400 validation verification)
    allowExpected400 = true;
    await page.fill('#auth-mobile-otp', '111111');
    await page.click('button[type="submit"]:has-text("Verify & Continue")');
    await page.waitForSelector('text=Incorrect verification OTP');
    allowExpected400 = false;

    // Valid OTP -> routes to /profile-setup
    await page.fill('#auth-mobile-otp', capturedOtps[capturedOtps.length - 1]);
    await page.click('button[type="submit"]:has-text("Verify & Continue")');
    await page.waitForURL('**/profile-setup');

    // Validate invalid future DOB rejected
    await page.fill('#setup-display-name', 'E2E_Defender');
    await page.fill('#setup-dob', '2099-01-01');
    await page.click('button[type="submit"]:has-text("Continue to Learning Preferences")');
    await page.waitForSelector('text=Date of birth cannot be in the future.');

    // Enter valid DOB -> Staff preselected -> /onboarding
    await page.fill('#setup-dob', '2003-04-12');
    await page.waitForSelector('text=Calculated Age:');
    await page.click('button[type="submit"]:has-text("Continue to Learning Preferences")');
    await page.waitForURL('**/onboarding');
    await page.click('button:has-text("Intermediate")');
    await page.click('button:has-text("Enter Gaming Hub")');
    await page.waitForURL('**/dashboard');

    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForSelector('text=E2E_Defender');
    await page.waitForSelector('text=Staff Path');

    // Switch User Type in Profile from Staff -> General Public without losing XP
    await page.goto(`${baseUrl}/profile`, { waitUntil: 'networkidle' });
    await page.selectOption('#prof-user-type', 'general_public');
    await page.click('button[type="submit"]:has-text("Save Changes")');
    await page.waitForSelector('text=Profile, user type, and privacy settings saved.');
    await page.goto(`${baseUrl}/dashboard`, { waitUntil: 'networkidle' });
    await page.waitForSelector('text=General Public Path');

    // Log out and re-login with the same mobile number -> skips completed setup/onboarding and retains General Public path
    await page.goto(`${baseUrl}/dashboard`, { waitUntil: 'networkidle' });
    await page.click('button[title="Sign out"]');
    await page.waitForURL('**/auth');
    await page.fill('#auth-mobile-number', '9876501234');
    await page.click('button[type="submit"]:has-text("Send OTP")');
    await page.waitForSelector('#auth-mobile-otp');
    await page.fill('#auth-mobile-otp', capturedOtps[capturedOtps.length - 1]);
    await page.click('button[type="submit"]:has-text("Verify & Continue")');
    await page.waitForURL('**/dashboard');
    await page.waitForSelector('text=General Public Path');
    console.log('9. Guest-to-Mobile OTP Signup, Profile Setup, Onboarding, User Type Switch & Logout/Login Persistence passed');

    // Google OAuth unconfigured fallback check (must display setup message AND leave Mobile + Guest options visible!)
    await page.goto(`${baseUrl}/auth`, { waitUntil: 'networkidle' });
    await page.click('button:has-text("Continue with Google")');
    await page.waitForSelector('text=Google OAuth Configuration Required');
    await page.waitForSelector('#auth-mobile-number');
    await page.waitForSelector('button:has-text("Continue as a Guest")');

    // Google OAuth error feedback checks
    await page.goto(`${baseUrl}/auth?google_error=cancelled`, { waitUntil: 'networkidle' });
    await page.waitForSelector('text=Google sign-in was cancelled');
    await page.goto(`${baseUrl}/auth?google_error=redirect_uri_mismatch`, { waitUntil: 'networkidle' });
    await page.waitForSelector('text=Google OAuth redirect URI mismatch');
    await page.goto(`${baseUrl}/dashboard`, { waitUntil: 'networkidle' });

    // 10b. Character Customization inside Rewards Trophy Room
    await page.goto(`${baseUrl}/rewards`, { waitUntil: 'networkidle' });
    await page.click('button:has-text("Backpacks")');
    await page.click('button:has-text("Equip")');
    await page.waitForSelector('text=EQUIPPED');
    console.log('9b. Rewards Trophy Room & Character Gear Equip passed');

    // 11. Check Missions, Rewards, Leaderboard, Profile, and Mobile Responsive 375px
    for (const route of ['/missions', '/rewards', '/leaderboard', '/profile', '/games', '/dashboard']) {
      await page.goto(`${baseUrl}${route}`, { waitUntil: 'networkidle' });
      await assertNoEmDashOrOverflow(`Desktop ${route}`);
    }

    await page.setViewportSize({ width: 375, height: 812 });
    for (const route of ['/dashboard', '/games', '/missions', '/rewards', '/leaderboard', '/profile']) {
      await page.goto(`${baseUrl}${route}`, { waitUntil: 'networkidle' });
      await assertNoEmDashOrOverflow(`Mobile 375px ${route}`);
    }
    console.log('10. All routes desktop & mobile (375px) zero-overflow checks passed');

    assert.equal(consoleErrors.length, 0, `Console errors observed: ${consoleErrors.join(' | ')}`);
    assert.equal(pageErrors.length, 0, `Page errors observed: ${pageErrors.join(' | ')}`);
    console.log('ALL E2E BROWSER VERIFICATION CHECKS PASSED!');
  } finally {
    await browser.close();
    await new Promise<void>((resolve) => {
      server.close(() => {
        db.close();
        resolve();
      });
    });
  }
}

runE2E().catch((err) => {
  console.error('E2E verification failed:', err);
  process.exit(1);
});
