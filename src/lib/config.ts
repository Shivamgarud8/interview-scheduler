/**
 * Central Configuration File — Single Source of Truth
 * All system constants, templates, and settings live here.
 * Secrets (GMAIL_USER, GMAIL_APP_PASSWORD) are stored in Cloud secrets.
 */

// ─── Email Configuration ───
export const EMAIL_CONFIG = {
  PROVIDER: 'gmail',
  SENDER_NAME: 'FCT Interview Team',
  HOST: 'smtp.gmail.com',
  PORT: 587,
} as const;

// ─── Email Scheduling ───
export const SCHEDULE_CONFIG = {
  CERTIFICATE_SEND_TIME: '19:00', // 7 PM IST
  TIMEZONE: 'Asia/Kolkata',
  AUTO_EMAIL_ENABLED: true,
} as const;

// ─── Certification ───
export const CERTIFICATE_CONFIG = {
  ENABLED_DEFAULT: false,
  FORMAT: 'PDF' as const,
  SIGNATORY_NAME: 'Interview Board',
  SIGNATORY_TITLE: 'Hiring Manager',
  LOGO_PATH: '/assets/logo.png',
} as const;

// ─── Scoring & Award Constants ───
export const SCORING_CONFIG = {
  MAX_SKILLS: 5,
  MAX_SCORE_PER_SKILL: 5,
  TOTAL_MAX_SCORE: 25,
  SKILLS: [
    'Communication Skills',
    'Technical / Job Knowledge',
    'Problem-Solving Ability',
    'Positive Attitude & Professional Behavior',
    'Confidence & Body Language',
  ] as const,
  SKILL_KEYS: [
    'communication_skills',
    'technical_knowledge',
    'problem_solving',
    'attitude_behavior',
    'confidence_body_language',
  ] as const,
} as const;

export const AWARD_LABELS: Record<string, string> = {
  excellent: 'Excellent',
  very_good: 'Very Good',
  good: 'Good',
  average: 'Average',
  poor: 'Poor',
} as const;

// ─── Live Monitoring ───
export const MONITOR_CONFIG = {
  REFRESH_INTERVAL_SECONDS: 5,
  DEFAULT_STATUS: 'pending' as const,
  STATUS_DONE: 'done' as const,
} as const;

// ─── Excel Export ───
export const EXPORT_CONFIG = {
  ENABLED: true,
  FILE_PREFIX: 'Interview_Report',
  DATE_FORMAT: 'DD-MM-YYYY',
  COLUMNS: [
    'Interview Title',
    'Date',
    'Slot',
    'Student Name',
    'Email',
    'Mobile',
    'Award',
    'Total Score',
    'Status',
    'Certified',
  ] as const,
} as const;

// ─── Admin Defaults ───
export const ADMIN_CONFIG = {
  CAN_EDIT_EMAIL_TEMPLATES: true,
  CAN_ENABLE_CERTIFICATION: true,
  CAN_OVERRIDE_SCHEDULE: true,
} as const;

// ─── Email Templates (with {{placeholder}} support) ───
export const EMAIL_TEMPLATES = {
  SEAT_BOOKED: {
    subject: 'Interview Slot Booking Confirmed - FCT Interview System',
    body: `Dear {{name}},

🎉 Congratulations! Your seat {{seat_number}} is confirmed.
Interview: {{interview_title}}
Date: {{date}}
Time: {{time}}

Please:
✔ Reach 20 minutes early
✔ Stay calm and confident
✔ Bring a hard copy of your resume

Best regards,
FCT Interview Team`,
  },

  WALKIN_CONFIRMED: {
    subject: 'Walk-In Registration Confirmed - FCT Interview System',
    body: `Dear {{name}},

🚀 You have been registered as a walk-in candidate!
Assigned Slot: {{seat_number}}
Interview: {{interview_title}}
Date: {{date}}
Time: {{time}}

Please be present at the venue on time.

Best regards,
FCT Interview Team`,
  },

  MARKS: {
    subject: 'Interview Evaluation Results - FCT Interview System',
    body: `Hello {{name}},

Your interview evaluation is completed.

Interview: {{interview_title}}
Date: {{date}}
Score: {{score}} / 25
Award: {{award}}

Thank you for participating.

Best regards,
FCT Interview Team`,
  },

  CERTIFICATE: {
    subject: 'Interview Certificate - FCT Interview System',
    body: `Dear {{name}},

Congratulations 🎉
Please find attached your Interview Completion Certificate.

Interview: {{interview_title}}
Date: {{date}}
Score: {{score}} / 25
Award: {{award}}

Regards,
FCT Interview Team`,
  },
} as const;

// ─── Certificate Text Template ───
export const CERTIFICATE_TEXT_TEMPLATE = `Congratulations {{name}}!

You have successfully completed the interview for {{interview_title}}.
Slot: {{slot}}
Date: {{date}}
Score: {{score}} / 25
Award: {{award}}

We wish you great success.

${CERTIFICATE_CONFIG.SIGNATORY_NAME}
${CERTIFICATE_CONFIG.SIGNATORY_TITLE}`;

// ─── Slot Grid Colors ───
export const SLOT_COLORS = {
  AVAILABLE: 'bg-green-500',
  BOOKED: 'bg-red-500',
  SELECTED: 'bg-blue-500',
} as const;

// ─── Helper: Replace {{placeholders}} in templates ───
export const fillTemplate = (
  template: string,
  data: Record<string, string | number>
): string => {
  return Object.entries(data).reduce(
    (result, [key, value]) => result.replace(new RegExp(`{{${key}}}`, 'g'), String(value)),
    template
  );
};

// ─── Footer ───
export const FOOTER = {
  DEVELOPER_NAME: 'Shivam Garud',
  PORTFOLIO_URL: 'https://shivam-garud.vercel.app/',
} as const;
