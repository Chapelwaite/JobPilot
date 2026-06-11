import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const DEMO_EMAIL = 'demo@jobpilot.dev';
const DEMO_PASSWORD = 'password123';

// --- Relative date helpers (all dates computed from new Date()) ---
const now = new Date();

function daysFromNow(n) {
  const d = new Date(now);
  d.setDate(d.getDate() + n);
  return d;
}

function daysAgo(n) {
  return daysFromNow(-n);
}

function hoursFromNow(n) {
  const d = new Date(now);
  d.setHours(d.getHours() + n);
  return d;
}

// Set a specific clock time on a relative day (keeps things looking realistic).
function atTime(date, hour, minute = 0) {
  const d = new Date(date);
  d.setHours(hour, minute, 0, 0);
  return d;
}

async function main() {
  console.log('Seeding JobPilot demo data…');

  // 1. Remove any existing demo user (cascade clears all related rows).
  const existing = await prisma.user.findUnique({ where: { email: DEMO_EMAIL } });
  if (existing) {
    await prisma.user.delete({ where: { id: existing.id } });
    console.log(`Removed existing demo user (${existing.id}) and its related data.`);
  }

  // 2. Create the demo user.
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
  const user = await prisma.user.create({
    data: {
      fullName: 'Demo User',
      email: DEMO_EMAIL,
      passwordHash,
      targetRole: 'Full-stack Developer',
      targetLocation: 'Tbilisi, Georgia',
      preferredRemoteType: 'REMOTE',
      defaultCurrency: 'USD',
    },
  });
  const userId = user.id;
  console.log(`Created demo user ${user.email}`);

  // 3. Companies.
  const companyData = [
    {
      name: 'Google',
      website: 'https://careers.google.com',
      industry: 'Technology',
      location: 'Mountain View, CA',
      size: '10000+',
      notes: 'Big Tech. Long, multi-stage interview loop; expect a system design round.',
    },
    {
      name: 'Microsoft',
      website: 'https://careers.microsoft.com',
      industry: 'Technology',
      location: 'Redmond, WA',
      size: '10000+',
      notes: 'Strong remote culture. Azure and developer tooling teams hiring.',
    },
    {
      name: 'GitHub',
      website: 'https://github.com/about/careers',
      industry: 'Developer Tools',
      location: 'Remote (US)',
      size: '1000-5000',
      notes: 'Fully remote-friendly. Heavy emphasis on open-source contributions.',
    },
    {
      name: 'Cloudflare',
      website: 'https://www.cloudflare.com/careers',
      industry: 'Cloud Infrastructure',
      location: 'San Francisco, CA',
      size: '1000-5000',
      notes: 'Edge / networking focus. Fast-moving interview process.',
    },
    {
      name: 'Local Startup',
      website: 'https://localstartup.io',
      industry: 'SaaS',
      location: 'Tbilisi, Georgia',
      size: '11-50',
      notes: 'Early-stage product team. Generalist full-stack role, hybrid schedule.',
    },
  ];

  const companies = {};
  for (const c of companyData) {
    const created = await prisma.company.create({ data: { ...c, userId } });
    companies[c.name] = created;
  }
  console.log(`Created ${Object.keys(companies).length} companies`);

  // 4. CV versions (one marked default).
  const cvData = [
    {
      name: 'Frontend Junior CV',
      versionLabel: 'v1.0',
      targetRole: 'Junior Frontend Developer',
      fileUrl: 'https://example.com/cv/frontend-junior.pdf',
      notes: 'React + Tailwind focused. Highlights UI projects and accessibility work.',
      isDefault: false,
    },
    {
      name: 'Full-stack React Express CV',
      versionLabel: 'v2.1',
      targetRole: 'Full-stack Developer',
      fileUrl: 'https://example.com/cv/fullstack-react-express.pdf',
      notes: 'Primary CV. React, Node/Express, PostgreSQL, Prisma. Tailored for full-stack roles.',
      isDefault: true,
    },
    {
      name: 'Cybersecurity Junior CV',
      versionLabel: 'v1.0',
      targetRole: 'Junior Security Engineer',
      fileUrl: 'https://example.com/cv/cybersecurity-junior.pdf',
      notes: 'Emphasizes CTF results, secure coding, and pentest lab experience.',
      isDefault: false,
    },
    {
      name: 'Android Developer CV',
      versionLabel: 'v1.3',
      targetRole: 'Android Developer',
      fileUrl: 'https://example.com/cv/android-developer.pdf',
      notes: 'Kotlin / Jetpack Compose. Includes published Play Store apps.',
      isDefault: false,
    },
  ];

  const cvVersions = {};
  for (const cv of cvData) {
    const created = await prisma.cVVersion.create({ data: { ...cv, userId } });
    cvVersions[cv.name] = created;
  }
  console.log(`Created ${Object.keys(cvVersions).length} CV versions`);

  // Convenience handles.
  const FRONTEND_CV = cvVersions['Frontend Junior CV'].id;
  const FULLSTACK_CV = cvVersions['Full-stack React Express CV'].id;
  const SECURITY_CV = cvVersions['Cybersecurity Junior CV'].id;
  const ANDROID_CV = cvVersions['Android Developer CV'].id;

  // 5. Applications — 25+ spanning EVERY status.
  // appliedDate spread across the last ~10 weeks via daysAgo().
  const applicationData = [
    // SAVED (no appliedDate yet — just bookmarked)
    {
      jobTitle: 'Frontend Engineer',
      company: 'Google',
      cvId: FULLSTACK_CV,
      location: 'Mountain View, CA',
      remoteType: 'ONSITE',
      employmentType: 'FULL_TIME',
      salaryMin: 130000,
      salaryMax: 180000,
      currency: 'USD',
      status: 'SAVED',
      source: 'COMPANY_WEBSITE',
      appliedDate: null,
      jobPostUrl: 'https://careers.google.com/jobs/frontend-engineer',
      notes: 'Dream role. Need to polish portfolio before applying.',
    },
    {
      jobTitle: 'Software Engineer, Frontend',
      company: 'Cloudflare',
      cvId: FRONTEND_CV,
      location: 'Remote (EU)',
      remoteType: 'REMOTE',
      employmentType: 'FULL_TIME',
      salaryMin: 90000,
      salaryMax: 120000,
      currency: 'USD',
      status: 'SAVED',
      source: 'LINKEDIN',
      appliedDate: null,
      jobPostUrl: 'https://www.cloudflare.com/careers/jobs/frontend',
      nextFollowUpDate: daysFromNow(3),
      notes: 'Saw on LinkedIn. Edge dashboard team.',
    },
    {
      jobTitle: 'Junior Web Developer',
      company: 'Local Startup',
      cvId: FRONTEND_CV,
      location: 'Tbilisi, Georgia',
      remoteType: 'HYBRID',
      employmentType: 'FULL_TIME',
      salaryMin: 1500,
      salaryMax: 2500,
      currency: 'GEL',
      status: 'SAVED',
      source: 'REFERRAL',
      appliedDate: null,
      notes: 'Referred by a friend who works there.',
    },

    // APPLIED
    {
      jobTitle: 'Full-stack Developer',
      company: 'GitHub',
      cvId: FULLSTACK_CV,
      location: 'Remote (US)',
      remoteType: 'REMOTE',
      employmentType: 'FULL_TIME',
      salaryMin: 110000,
      salaryMax: 150000,
      currency: 'USD',
      status: 'APPLIED',
      source: 'LINKEDIN',
      appliedDate: daysAgo(5),
      nextFollowUpDate: daysFromNow(5),
      jobPostUrl: 'https://github.com/about/careers/fullstack',
      coverLetterUsed: 'Tailored cover letter referencing my open-source contributions.',
      notes: 'Submitted application via LinkedIn Easy Apply.',
    },
    {
      jobTitle: 'Backend Engineer (Node.js)',
      company: 'Cloudflare',
      cvId: FULLSTACK_CV,
      location: 'Remote (EU)',
      remoteType: 'REMOTE',
      employmentType: 'FULL_TIME',
      salaryMin: 95000,
      salaryMax: 130000,
      currency: 'USD',
      status: 'APPLIED',
      source: 'COMPANY_WEBSITE',
      appliedDate: daysAgo(8),
      nextFollowUpDate: daysFromNow(2),
      notes: 'Applied through their careers portal. Workers / API team.',
    },
    {
      jobTitle: 'React Developer',
      company: 'Local Startup',
      cvId: FRONTEND_CV,
      location: 'Tbilisi, Georgia',
      remoteType: 'HYBRID',
      employmentType: 'CONTRACT',
      salaryMin: 2000,
      salaryMax: 3000,
      currency: 'GEL',
      status: 'APPLIED',
      source: 'EMAIL',
      appliedDate: daysAgo(11),
      notes: 'Emailed CV directly to the CTO.',
    },
    {
      jobTitle: 'Software Engineer Intern',
      company: 'Microsoft',
      cvId: FULLSTACK_CV,
      location: 'Redmond, WA',
      remoteType: 'ONSITE',
      employmentType: 'INTERNSHIP',
      salaryMin: 7000,
      salaryMax: 9000,
      currency: 'USD',
      status: 'APPLIED',
      source: 'INDEED',
      appliedDate: daysAgo(14),
      notes: 'Summer internship program. Long shot but worth trying.',
    },

    // SCREENING
    {
      jobTitle: 'Frontend Engineer II',
      company: 'Microsoft',
      cvId: FULLSTACK_CV,
      location: 'Remote (US)',
      remoteType: 'REMOTE',
      employmentType: 'FULL_TIME',
      salaryMin: 120000,
      salaryMax: 160000,
      currency: 'USD',
      status: 'SCREENING',
      source: 'LINKEDIN',
      appliedDate: daysAgo(18),
      nextFollowUpDate: daysFromNow(1),
      notes: 'Recruiter reached out. Initial phone screen scheduled.',
    },
    {
      jobTitle: 'Full-stack Engineer',
      company: 'GitHub',
      cvId: FULLSTACK_CV,
      location: 'Remote (US)',
      remoteType: 'REMOTE',
      employmentType: 'FULL_TIME',
      salaryMin: 115000,
      salaryMax: 155000,
      currency: 'USD',
      status: 'SCREENING',
      source: 'REFERRAL',
      appliedDate: daysAgo(21),
      notes: 'Referral from a former colleague. Recruiter screen done, waiting on next steps.',
    },
    {
      jobTitle: 'Junior Full-stack Developer',
      company: 'Local Startup',
      cvId: FULLSTACK_CV,
      location: 'Tbilisi, Georgia',
      remoteType: 'HYBRID',
      employmentType: 'FULL_TIME',
      salaryMin: 2500,
      salaryMax: 3500,
      currency: 'GEL',
      status: 'SCREENING',
      source: 'REFERRAL',
      appliedDate: daysAgo(24),
      notes: 'Quick intro call with the founder went well.',
    },

    // INTERVIEW
    {
      jobTitle: 'Software Engineer',
      company: 'Google',
      cvId: FULLSTACK_CV,
      location: 'Mountain View, CA',
      remoteType: 'ONSITE',
      employmentType: 'FULL_TIME',
      salaryMin: 140000,
      salaryMax: 190000,
      currency: 'USD',
      status: 'INTERVIEW',
      source: 'COMPANY_WEBSITE',
      appliedDate: daysAgo(28),
      nextFollowUpDate: daysFromNow(4),
      coverLetterUsed: 'Standard cover letter, customized intro paragraph.',
      notes: 'Passed recruiter screen. Onsite loop being scheduled.',
    },
    {
      jobTitle: 'Frontend Developer',
      company: 'Cloudflare',
      cvId: FRONTEND_CV,
      location: 'Remote (EU)',
      remoteType: 'REMOTE',
      employmentType: 'FULL_TIME',
      salaryMin: 90000,
      salaryMax: 125000,
      currency: 'USD',
      status: 'INTERVIEW',
      source: 'LINKEDIN',
      appliedDate: daysAgo(30),
      nextFollowUpDate: daysFromNow(6),
      notes: 'HR screen passed. Technical interview coming up.',
    },
    {
      jobTitle: 'Product Engineer',
      company: 'Local Startup',
      cvId: FULLSTACK_CV,
      location: 'Tbilisi, Georgia',
      remoteType: 'HYBRID',
      employmentType: 'FULL_TIME',
      salaryMin: 3000,
      salaryMax: 4000,
      currency: 'GEL',
      status: 'INTERVIEW',
      source: 'REFERRAL',
      appliedDate: daysAgo(33),
      notes: 'Met the team. Final culture-fit chat pending.',
    },

    // TECHNICAL_TEST
    {
      jobTitle: 'Backend Developer',
      company: 'GitHub',
      cvId: FULLSTACK_CV,
      location: 'Remote (US)',
      remoteType: 'REMOTE',
      employmentType: 'FULL_TIME',
      salaryMin: 120000,
      salaryMax: 160000,
      currency: 'USD',
      status: 'TECHNICAL_TEST',
      source: 'LINKEDIN',
      appliedDate: daysAgo(35),
      nextFollowUpDate: daysFromNow(2),
      notes: 'Received a take-home coding challenge. Due soon.',
    },
    {
      jobTitle: 'Full-stack Engineer (React/Node)',
      company: 'Microsoft',
      cvId: FULLSTACK_CV,
      location: 'Remote (US)',
      remoteType: 'REMOTE',
      employmentType: 'FULL_TIME',
      salaryMin: 125000,
      salaryMax: 165000,
      currency: 'USD',
      status: 'TECHNICAL_TEST',
      source: 'COMPANY_WEBSITE',
      appliedDate: daysAgo(38),
      notes: 'Online assessment (HackerRank) in progress.',
    },

    // OFFER
    {
      jobTitle: 'Frontend Engineer',
      company: 'Local Startup',
      cvId: FRONTEND_CV,
      location: 'Tbilisi, Georgia',
      remoteType: 'HYBRID',
      employmentType: 'FULL_TIME',
      salaryMin: 3500,
      salaryMax: 4500,
      currency: 'GEL',
      status: 'OFFER',
      source: 'REFERRAL',
      appliedDate: daysAgo(42),
      nextFollowUpDate: daysFromNow(3),
      notes: 'Verbal offer received! Reviewing the written contract.',
    },
    {
      jobTitle: 'Junior Full-stack Developer',
      company: 'Cloudflare',
      cvId: FULLSTACK_CV,
      location: 'Remote (EU)',
      remoteType: 'REMOTE',
      employmentType: 'FULL_TIME',
      salaryMin: 85000,
      salaryMax: 110000,
      currency: 'USD',
      status: 'OFFER',
      source: 'LINKEDIN',
      appliedDate: daysAgo(46),
      notes: 'Offer extended after final round. Negotiating start date.',
    },

    // REJECTED
    {
      jobTitle: 'Senior Frontend Engineer',
      company: 'Google',
      cvId: FRONTEND_CV,
      location: 'Mountain View, CA',
      remoteType: 'ONSITE',
      employmentType: 'FULL_TIME',
      salaryMin: 160000,
      salaryMax: 210000,
      currency: 'USD',
      status: 'REJECTED',
      source: 'COMPANY_WEBSITE',
      appliedDate: daysAgo(50),
      notes: 'Rejected — they wanted more years of experience for the senior level.',
    },
    {
      jobTitle: 'Full-stack Developer',
      company: 'Microsoft',
      cvId: FULLSTACK_CV,
      location: 'Redmond, WA',
      remoteType: 'ONSITE',
      employmentType: 'FULL_TIME',
      salaryMin: 120000,
      salaryMax: 160000,
      currency: 'USD',
      status: 'REJECTED',
      source: 'INDEED',
      appliedDate: daysAgo(55),
      notes: 'Did not pass the technical screen. Good feedback on communication.',
    },
    {
      jobTitle: 'React Native Developer',
      company: 'GitHub',
      cvId: ANDROID_CV,
      location: 'Remote (US)',
      remoteType: 'REMOTE',
      employmentType: 'CONTRACT',
      salaryMin: 80000,
      salaryMax: 110000,
      currency: 'USD',
      status: 'REJECTED',
      source: 'LINKEDIN',
      appliedDate: daysAgo(60),
      notes: 'Position was put on hold, then filled internally.',
    },
    {
      jobTitle: 'Security Engineer Intern',
      company: 'Cloudflare',
      cvId: SECURITY_CV,
      location: 'Remote (US)',
      remoteType: 'REMOTE',
      employmentType: 'INTERNSHIP',
      salaryMin: 6000,
      salaryMax: 8000,
      currency: 'USD',
      status: 'REJECTED',
      source: 'COMPANY_WEBSITE',
      appliedDate: daysAgo(63),
      notes: 'Strong CTF background, but they needed a current student.',
    },

    // WITHDRAWN
    {
      jobTitle: 'Android Developer',
      company: 'Local Startup',
      cvId: ANDROID_CV,
      location: 'Tbilisi, Georgia',
      remoteType: 'ONSITE',
      employmentType: 'FULL_TIME',
      salaryMin: 2000,
      salaryMax: 3000,
      currency: 'GEL',
      status: 'WITHDRAWN',
      source: 'OTHER',
      appliedDate: daysAgo(66),
      notes: 'Withdrew — accepted a different direction (full-stack over mobile).',
    },
    {
      jobTitle: 'Junior Security Analyst',
      company: 'Microsoft',
      cvId: SECURITY_CV,
      location: 'Remote (US)',
      remoteType: 'REMOTE',
      employmentType: 'FULL_TIME',
      salaryMin: 90000,
      salaryMax: 120000,
      currency: 'USD',
      status: 'WITHDRAWN',
      source: 'LINKEDIN',
      appliedDate: daysAgo(70),
      notes: 'Withdrew to focus on full-stack roles.',
    },

    // A few extra to comfortably exceed 25 and add variety.
    {
      jobTitle: 'Web Developer',
      company: 'GitHub',
      cvId: FRONTEND_CV,
      location: 'Remote (US)',
      remoteType: 'REMOTE',
      employmentType: 'PART_TIME',
      salaryMin: 50000,
      salaryMax: 70000,
      currency: 'USD',
      status: 'APPLIED',
      source: 'OTHER',
      appliedDate: daysAgo(9),
      notes: 'Part-time contributor-style role on the docs team.',
    },
    {
      jobTitle: 'Software Engineer, Early Career',
      company: 'Google',
      cvId: FULLSTACK_CV,
      location: 'Remote (US)',
      remoteType: 'REMOTE',
      employmentType: 'FULL_TIME',
      salaryMin: 125000,
      salaryMax: 165000,
      currency: 'USD',
      status: 'SCREENING',
      source: 'COMPANY_WEBSITE',
      appliedDate: daysAgo(16),
      nextFollowUpDate: daysFromNow(7),
      notes: 'Early-career program. Online assessment invite received.',
    },
    {
      jobTitle: 'Frontend Engineer (Contract)',
      company: 'Cloudflare',
      cvId: FRONTEND_CV,
      location: 'Remote (EU)',
      remoteType: 'REMOTE',
      employmentType: 'CONTRACT',
      salaryMin: 70000,
      salaryMax: 95000,
      currency: 'USD',
      status: 'INTERVIEW',
      source: 'INDEED',
      appliedDate: daysAgo(26),
      nextFollowUpDate: daysFromNow(5),
      notes: '6-month contract with extension potential. Technical round scheduled.',
    },
  ];

  const applications = [];
  for (const a of applicationData) {
    const company = companies[a.company];
    const created = await prisma.application.create({
      data: {
        userId,
        companyId: company.id,
        cvVersionId: a.cvId,
        jobTitle: a.jobTitle,
        companyName: company.name,
        companyWebsite: company.website,
        jobPostUrl: a.jobPostUrl ?? null,
        location: a.location,
        remoteType: a.remoteType,
        employmentType: a.employmentType,
        salaryMin: a.salaryMin ?? null,
        salaryMax: a.salaryMax ?? null,
        currency: a.currency,
        status: a.status,
        source: a.source,
        appliedDate: a.appliedDate ?? null,
        nextFollowUpDate: a.nextFollowUpDate ?? null,
        coverLetterUsed: a.coverLetterUsed ?? null,
        notes: a.notes ?? null,
      },
    });
    applications.push(created);
  }
  console.log(`Created ${applications.length} applications across all statuses`);

  // Helper to grab a seeded application by jobTitle + companyName.
  const findApp = (jobTitle, companyName) =>
    applications.find((x) => x.jobTitle === jobTitle && x.companyName === companyName);

  // 6. Interviews — linked to interview-stage apps; some future, some past; varied results.
  const googleSE = findApp('Software Engineer', 'Google');
  const cloudflareFE = findApp('Frontend Developer', 'Cloudflare');
  const startupProduct = findApp('Product Engineer', 'Local Startup');
  const cloudflareContract = findApp('Frontend Engineer (Contract)', 'Cloudflare');
  const githubBackend = findApp('Backend Developer', 'GitHub');
  const startupOffer = findApp('Frontend Engineer', 'Local Startup');
  const cloudflareOffer = findApp('Junior Full-stack Developer', 'Cloudflare');

  const interviewData = [
    // Google SE — full loop (past HR + technical passed, future final).
    {
      applicationId: googleSE.id,
      type: 'HR_SCREEN',
      scheduledAt: atTime(daysAgo(20), 15),
      durationMinutes: 30,
      locationOrLink: 'https://meet.google.com/abc-defg-hij',
      interviewerName: 'Sarah Mitchell',
      result: 'PASSED',
      notes: 'Recruiter screen. Discussed background and role expectations.',
    },
    {
      applicationId: googleSE.id,
      type: 'TECHNICAL',
      scheduledAt: atTime(daysAgo(8), 17),
      durationMinutes: 60,
      locationOrLink: 'https://meet.google.com/klm-nopq-rst',
      interviewerName: 'David Chen',
      result: 'PASSED',
      notes: 'Coding round — two algorithm problems. Went well.',
    },
    {
      applicationId: googleSE.id,
      type: 'FINAL',
      scheduledAt: atTime(daysFromNow(4), 16),
      durationMinutes: 45,
      locationOrLink: 'Onsite — Building 40, Mountain View',
      interviewerName: 'Hiring Committee',
      result: 'PENDING',
      notes: 'Final onsite loop. Prepare system design and behavioral.',
    },

    // Cloudflare Frontend Developer — HR passed, technical upcoming.
    {
      applicationId: cloudflareFE.id,
      type: 'HR_SCREEN',
      scheduledAt: atTime(daysAgo(12), 14),
      durationMinutes: 30,
      locationOrLink: 'https://zoom.us/j/123456789',
      interviewerName: 'Emily Roberts',
      result: 'PASSED',
      notes: 'Friendly intro call. Talked through remote setup and timezone overlap.',
    },
    {
      applicationId: cloudflareFE.id,
      type: 'TECHNICAL',
      scheduledAt: atTime(daysFromNow(6), 18),
      durationMinutes: 90,
      locationOrLink: 'https://zoom.us/j/987654321',
      interviewerName: 'Marcus Lee',
      result: 'PENDING',
      notes: 'Live coding + frontend architecture discussion.',
    },

    // Local Startup Product Engineer — technical passed, final culture-fit upcoming.
    {
      applicationId: startupProduct.id,
      type: 'TECHNICAL',
      scheduledAt: atTime(daysAgo(6), 13),
      durationMinutes: 60,
      locationOrLink: 'Office — Tbilisi',
      interviewerName: 'Nino Beridze',
      result: 'PASSED',
      notes: 'Pair-programming session on a small feature. Good vibes.',
    },
    {
      applicationId: startupProduct.id,
      type: 'FINAL',
      scheduledAt: atTime(daysFromNow(2), 12),
      durationMinutes: 45,
      locationOrLink: 'Office — Tbilisi',
      interviewerName: 'Giorgi Kapanadze (Founder)',
      result: 'PENDING',
      notes: 'Culture-fit and offer discussion.',
    },

    // Cloudflare contract — technical scheduled (future).
    {
      applicationId: cloudflareContract.id,
      type: 'TECHNICAL',
      scheduledAt: atTime(daysFromNow(5), 16),
      durationMinutes: 60,
      locationOrLink: 'https://zoom.us/j/555111222',
      interviewerName: 'Priya Nair',
      result: 'PENDING',
      notes: 'Contract role technical screen.',
    },

    // GitHub Backend — HR screen done (past), result pending feedback.
    {
      applicationId: githubBackend.id,
      type: 'HR_SCREEN',
      scheduledAt: atTime(daysAgo(3), 15),
      durationMinutes: 30,
      locationOrLink: 'https://meet.google.com/uvw-xyza-bcd',
      interviewerName: 'Alex Johnson',
      result: 'PENDING',
      notes: 'Initial screen before the take-home challenge.',
    },

    // Local Startup OFFER — full loop already passed.
    {
      applicationId: startupOffer.id,
      type: 'HR_SCREEN',
      scheduledAt: atTime(daysAgo(38), 11),
      durationMinutes: 30,
      locationOrLink: 'Phone',
      interviewerName: 'Tamar Lomidze',
      result: 'PASSED',
      notes: 'Quick screen, moved fast to technical.',
    },
    {
      applicationId: startupOffer.id,
      type: 'FINAL',
      scheduledAt: atTime(daysAgo(30), 14),
      durationMinutes: 60,
      locationOrLink: 'Office — Tbilisi',
      interviewerName: 'Giorgi Kapanadze (Founder)',
      result: 'PASSED',
      notes: 'Final round passed — led to the offer.',
    },

    // Cloudflare OFFER — final passed.
    {
      applicationId: cloudflareOffer.id,
      type: 'FINAL',
      scheduledAt: atTime(daysAgo(34), 17),
      durationMinutes: 60,
      locationOrLink: 'https://zoom.us/j/444333222',
      interviewerName: 'Jordan Smith',
      result: 'PASSED',
      notes: 'Strong final round. Offer followed a few days later.',
    },
  ];

  for (const iv of interviewData) {
    await prisma.interview.create({ data: { userId, ...iv } });
  }
  console.log(`Created ${interviewData.length} interviews`);

  // 7. Tasks — 5, varied priorities/due dates, some linked to applications.
  const githubFullstack = findApp('Full-stack Developer', 'GitHub');
  const taskData = [
    {
      title: 'Send follow-up email',
      description: 'Follow up with the GitHub recruiter about next steps on my application.',
      dueDate: daysFromNow(1),
      priority: 'HIGH',
      isCompleted: false,
      applicationId: githubFullstack ? githubFullstack.id : null,
    },
    {
      title: 'Prepare React questions',
      description: 'Review hooks, performance, and state management for the Cloudflare technical round.',
      dueDate: daysFromNow(4),
      priority: 'HIGH',
      isCompleted: false,
      applicationId: cloudflareFE.id,
    },
    {
      title: 'Research company',
      description: 'Read up on Google’s team structure and recent product launches before the final loop.',
      dueDate: daysFromNow(3),
      priority: 'MEDIUM',
      isCompleted: false,
      applicationId: googleSE.id,
    },
    {
      title: 'Finish coding challenge',
      description: 'Complete and submit the GitHub take-home backend challenge.',
      dueDate: daysFromNow(2),
      priority: 'HIGH',
      isCompleted: false,
      applicationId: githubBackend.id,
    },
    {
      title: 'Update CV',
      description: 'Refresh the full-stack CV with the latest project and tweak the summary.',
      dueDate: daysAgo(2),
      priority: 'LOW',
      isCompleted: true,
      applicationId: null,
    },
  ];

  for (const t of taskData) {
    await prisma.task.create({ data: { userId, ...t } });
  }
  console.log(`Created ${taskData.length} tasks`);

  // 8. Notes — 3, with tags; linked to app/company where it makes sense.
  const noteData = [
    {
      title: 'Company research notes',
      content:
        'Google: huge interview loop (recruiter -> phone technical -> onsite x4 + hiring committee). '
        + 'Focus areas: data structures, algorithms, and system design. '
        + 'Team I am interviewing with works on developer-facing frontend tooling.',
      tags: ['research', 'google', 'preparation'],
      applicationId: googleSE.id,
      companyId: companies['Google'].id,
    },
    {
      title: 'Interview feedback',
      content:
        'Cloudflare HR screen went well — interviewer liked my remote-work experience. '
        + 'Action items: brush up on edge/CDN concepts and prepare a concrete example of optimizing a slow React page.',
      tags: ['feedback', 'cloudflare', 'interview'],
      applicationId: cloudflareFE.id,
      companyId: companies['Cloudflare'].id,
    },
    {
      title: 'Questions to ask recruiter',
      content:
        '1. What does the team structure look like?\n'
        + '2. What is the on-call / support expectation?\n'
        + '3. How is performance reviewed in the first 6 months?\n'
        + '4. What is the typical timeline from offer to start date?\n'
        + '5. Remote vs hybrid expectations going forward?',
      tags: ['questions', 'general'],
      applicationId: null,
      companyId: null,
    },
  ];

  for (const n of noteData) {
    await prisma.note.create({ data: { userId, ...n } });
  }
  console.log(`Created ${noteData.length} notes`);

  // 9. Timeline events — for a couple of applications.
  const timelineData = [
    // Google SE journey.
    {
      applicationId: googleSE.id,
      type: 'APPLICATION_CREATED',
      message: 'Application created for Software Engineer at Google.',
      metadata: { status: 'APPLIED' },
      createdAt: atTime(daysAgo(28), 9),
    },
    {
      applicationId: googleSE.id,
      type: 'STATUS_CHANGED',
      message: 'Status changed from APPLIED to SCREENING.',
      metadata: { from: 'APPLIED', to: 'SCREENING' },
      createdAt: atTime(daysAgo(22), 10),
    },
    {
      applicationId: googleSE.id,
      type: 'INTERVIEW_SCHEDULED',
      message: 'HR screen scheduled with Sarah Mitchell.',
      metadata: { interviewType: 'HR_SCREEN' },
      createdAt: atTime(daysAgo(21), 11),
    },
    {
      applicationId: googleSE.id,
      type: 'STATUS_CHANGED',
      message: 'Status changed from SCREENING to INTERVIEW.',
      metadata: { from: 'SCREENING', to: 'INTERVIEW' },
      createdAt: atTime(daysAgo(19), 16),
    },
    {
      applicationId: googleSE.id,
      type: 'INTERVIEW_SCHEDULED',
      message: 'Final onsite loop scheduled.',
      metadata: { interviewType: 'FINAL' },
      createdAt: atTime(daysAgo(2), 13),
    },

    // Local Startup OFFER journey.
    {
      applicationId: startupOffer.id,
      type: 'APPLICATION_CREATED',
      message: 'Application created for Frontend Engineer at Local Startup.',
      metadata: { status: 'APPLIED' },
      createdAt: atTime(daysAgo(42), 9),
    },
    {
      applicationId: startupOffer.id,
      type: 'STATUS_CHANGED',
      message: 'Status changed from APPLIED to INTERVIEW.',
      metadata: { from: 'APPLIED', to: 'INTERVIEW' },
      createdAt: atTime(daysAgo(39), 12),
    },
    {
      applicationId: startupOffer.id,
      type: 'INTERVIEW_SCHEDULED',
      message: 'Final round scheduled with the founder.',
      metadata: { interviewType: 'FINAL' },
      createdAt: atTime(daysAgo(31), 10),
    },
    {
      applicationId: startupOffer.id,
      type: 'STATUS_CHANGED',
      message: 'Status changed from INTERVIEW to OFFER.',
      metadata: { from: 'INTERVIEW', to: 'OFFER' },
      createdAt: atTime(daysAgo(29), 15),
    },
  ];

  for (const ev of timelineData) {
    await prisma.timelineEvent.create({ data: { userId, ...ev } });
  }
  console.log(`Created ${timelineData.length} timeline events`);

  // 10. Summary.
  console.log('\nSeed complete:');
  console.log(`  User:           ${user.email} (password: ${DEMO_PASSWORD})`);
  console.log(`  Companies:      ${Object.keys(companies).length}`);
  console.log(`  CV versions:    ${Object.keys(cvVersions).length}`);
  console.log(`  Applications:   ${applications.length}`);
  console.log(`  Interviews:     ${interviewData.length}`);
  console.log(`  Tasks:          ${taskData.length}`);
  console.log(`  Notes:          ${noteData.length}`);
  console.log(`  Timeline events: ${timelineData.length}`);
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
