import { FOLLOWUP_DAYS, type FollowupDay } from '@/src/api/roles';

export interface FollowupUnlockState {
  unlockedDays: Set<FollowupDay>;
  stoppedAtDay: FollowupDay | null;
}

export function getFollowupUnlockState(
  maxDayInfo?: Record<string, any> | null
): FollowupUnlockState {
  const unlocked = new Set<FollowupDay>([3]);
  if (!maxDayInfo) {
    return { unlockedDays: unlocked, stoppedAtDay: null };
  }

  let stoppedAtDay: FollowupDay | null = null;
  for (const key of Object.keys(maxDayInfo)) {
    if (key.startsWith('disableDay') && maxDayInfo[key] === 'YES') {
      const parsed = Number(key.replace('disableDay', ''));
      if (FOLLOWUP_DAYS.includes(parsed as FollowupDay)) {
        stoppedAtDay = parsed as FollowupDay;
        break;
      }
    }
  }

  if (stoppedAtDay !== null) {
    FOLLOWUP_DAYS.forEach((d) => {
      if (d <= stoppedAtDay!) unlocked.add(d);
    });
    return { unlockedDays: unlocked, stoppedAtDay };
  }

  const maxDay = Number(maxDayInfo.max_day || 0);
  const idx = FOLLOWUP_DAYS.indexOf(maxDay as FollowupDay);
  if (idx >= 0) {
    const maxUnlockedIdx = Math.min(FOLLOWUP_DAYS.length - 1, idx + 1);
    for (let i = 0; i <= maxUnlockedIdx; i++) {
      unlocked.add(FOLLOWUP_DAYS[i]);
    }
  }

  return { unlockedDays: unlocked, stoppedAtDay: null };
}

export function isFollowupEligible(patient: any): boolean {
  if (!patient) return false;
  const enrolled =
    String(patient.patient_enrolled || '').toLowerCase() === 'yes';
  const cipla =
    String(patient.cipla_brand_prescribed || '').toLowerCase() === 'yes';
  const hasRx =
    Boolean(patient.prescription_file) ||
    (Array.isArray(patient.prescription_files) &&
      patient.prescription_files.length > 0);
  const hasConsent = Boolean(patient.consent_form_file);
  const notRejected = patient.approved_status !== 'Rejected';
  return enrolled && cipla && hasRx && hasConsent && notRejected;
}

export interface FollowupDetailField {
  label: string;
  field: string;
  showWhen?: string;
  inputType?: 'text' | 'date' | 'options';
  options?: string[];
}

export interface FollowupQuestionDef {
  id: string;
  question: string;
  field: string;
  options?: string[];
  multiSelect?: boolean;
  detailFields?: FollowupDetailField[];
}

export const CALL_CONNECT_SUBREMARKS = [
  'DND the Patient',
  'Journey Completed',
  'Call Rescheduled by the Patient',
  'Wrong Number – DND the Patient',
  'Language Barrier',
  'Call Completed',
  'Call Disconnected by the Patient',
];

export const NO_RESPONSE_SUBREMARKS = ['Ringing', 'Call Busy', 'Switched Off'];

export const DROP_OUT_SUBREMARKS = [
  'DND',
  'Invalid number',
  'Wrong number',
  'Out of service',
  'Patient does not want follow-up call',
  'Incoming calls not available',
  'Patient expired',
  'Doctor has changed the medication',
];

function medsCheckQuestions(day: number): FollowupQuestionDef[] {
  const p = `day${day}`;
  return [
    {
      id: `${p}_meds`,
      question: '1. Are you taking your prescribed medicines regularly?',
      field: `${p}_meds`,
      options: ['Yes', 'No'],
      detailFields: [{ label: 'Reason', field: `${p}_meds_reason`, showWhen: 'No' }],
    },
    {
      id: `${p}_doctor`,
      question: '2. Have you visited your doctor recently for a follow-up?',
      field: `${p}_doctor`,
      options: ['Yes', 'No'],
      detailFields: [{ label: 'Reason', field: `${p}_doctor_reason`, showWhen: 'No' }],
    },
    {
      id: `${p}_bp`,
      question: '3. What was your latest blood pressure reading?',
      field: `${p}_bp`,
      options: ['Yes', 'No'],
      detailFields: [
        { label: 'BP Value', field: `${p}_bp_value`, showWhen: 'Yes' },
        { label: 'Remarks', field: `${p}_bp_remarks`, showWhen: 'No' },
      ],
    },
    {
      id: `${p}_weight`,
      question: '4. Do you know your current weight (kg)?',
      field: `${p}_weight`,
    },
    {
      id: `${p}_breathless`,
      question: '5. Do you feel breathless?',
      field: `${p}_breathless`,
      options: [
        'No breathlessness',
        'While climbing stairs',
        'While sitting',
        'While changing clothes',
        'Cannot lie down flat',
      ],
    },
    {
      id: `${p}_yoga_schedule`,
      question: '6. Would you like to schedule a yoga session as part of your care plan?',
      field: `${p}_yoga_schedule`,
      options: ['Yes', 'No'],
      detailFields: [
        { label: 'Reason', field: `${p}_yoga_schedule_reason`, showWhen: 'No' },
      ],
    },
    {
      id: `${p}_yoga_tried`,
      question: '7. Have you tried any yoga or breathing exercises earlier?',
      field: `${p}_yoga_tried`,
      options: ['Yes', 'No'],
      detailFields: [
        {
          label: 'Difficulties?',
          field: `${p}_yoga_difficult`,
          showWhen: 'Yes',
          inputType: 'options',
          options: ['Yes', 'No'],
        },
        { label: 'Difficulty Reason', field: `${p}_yoga_difficult_reason`, showWhen: 'Yes' },
      ],
    },
    {
      id: `${p}_yoga_required`,
      question: '8. Yoga Session Required?',
      field: `${p}_yoga_required`,
      options: ['Yes', 'No'],
      detailFields: [
        {
          label: 'Planned Date',
          field: `${p}_yoga_planned_date`,
          showWhen: 'Yes',
          inputType: 'date',
        },
        { label: 'Reason', field: `${p}_yoga_required_reason`, showWhen: 'No' },
      ],
    },
    {
      id: `${p}_ae`,
      question: '9. AE REPORT?',
      field: `${p}_ae_report`,
      options: ['Yes', 'No'],
    },
  ];
}

function stockAndFluidQuestions(day: number): FollowupQuestionDef[] {
  const p = `day${day}`;
  return [
    {
      id: `${p}_meds`,
      question: '1. Are you taking your medicines regularly as advised by your doctor?',
      field: `${p}_meds`,
      options: ['Yes', 'No'],
      detailFields: [{ label: 'Reason', field: `${p}_meds_reason`, showWhen: 'No' }],
    },
    {
      id: `${p}_stock`,
      question: '2. Do you have enough stock of medicines?',
      field: `${p}_stock`,
      options: ['Yes', 'No'],
    },
    {
      id: `${p}_changes`,
      question: '3. Has your doctor added or changed any medication recently?',
      field: `${p}_changes`,
      options: ['Yes', 'No'],
    },
    {
      id: `${p}_bp`,
      question: '4. Recent BP Reading',
      field: `${p}_bp`,
      options: ['Yes', 'No'],
      detailFields: [{ label: 'BP Value', field: `${p}_bp_value`, showWhen: 'Yes' }],
    },
    {
      id: `${p}_weight`,
      question: '5. Current weight (kg)',
      field: `${p}_weight`,
    },
    {
      id: `${p}_rbs`,
      question: '6. Have you checked your blood sugar level (RBS) recently?',
      field: `${p}_rbs`,
      options: ['Yes', 'No'],
      detailFields: [
        { label: 'RBS Value (mg/dL)', field: `${p}_rbs_value`, showWhen: 'Yes' },
        { label: 'Reason', field: `${p}_rbs_reason`, showWhen: 'No' },
      ],
    },
    {
      id: `${p}_fluid`,
      question: '7a. Fluid Intake over the past few days',
      field: `${p}_fluid`,
      options: ['Adequate', 'Increased', 'Decreased'],
    },
    {
      id: `${p}_urine`,
      question: '7b. Urine Output over the past few days',
      field: `${p}_urine`,
      options: ['Normal', 'Increased', 'Reduced'],
    },
    {
      id: `${p}_breathless`,
      question: '8. How is your breathing (NYHA Classification)?',
      field: `${p}_breathless`,
      options: [
        'No breathlessness',
        'While climbing stairs',
        'While sitting',
        'While changing clothes',
        'Cannot lie down flat',
      ],
    },
    {
      id: `${p}_yoga`,
      question: '9. Have you attended any yoga sessions yet?',
      field: `${p}_yoga`,
      options: ['Yes', 'No'],
      detailFields: [{ label: 'Reason', field: `${p}_yoga_reason`, showWhen: 'No' }],
    },
    {
      id: `${p}_ae`,
      question: '10. AE REPORT?',
      field: `${p}_ae_report`,
      options: ['Yes', 'No'],
    },
  ];
}

function dietAndCareQuestions(day: number): FollowupQuestionDef[] {
  const p = `day${day}`;
  return [
    {
      id: `${p}_meds`,
      question: '1. Are you taking your medicines regularly and on time?',
      field: `${p}_meds`,
      options: ['Yes', 'No'],
      detailFields: [{ label: 'Reason', field: `${p}_meds_reason`, showWhen: 'No' }],
    },
    {
      id: `${p}_bp`,
      question: '2. Recent blood pressure (BP) reading',
      field: `${p}_bp`,
      options: ['Yes', 'No'],
      detailFields: [{ label: 'BP Value', field: `${p}_bp_value`, showWhen: 'Yes' }],
    },
    {
      id: `${p}_rbs`,
      question: '3. Recent blood sugar level (RBS) reading',
      field: `${p}_rbs`,
      options: ['Yes', 'No'],
      detailFields: [{ label: 'RBS Value (mg/dL)', field: `${p}_rbs_value`, showWhen: 'Yes' }],
    },
    {
      id: `${p}_weight`,
      question: '4. Current weight (kg)',
      field: `${p}_weight`,
    },
    {
      id: `${p}_hba1c`,
      question: '5. Do you know your last HbA1c value?',
      field: `${p}_hba1c`,
      options: ['Yes', 'No'],
      detailFields: [
        { label: 'HbA1c Value', field: `${p}_hba1c_value`, showWhen: 'Yes' },
        { label: 'Last Checked', field: `${p}_hba1c_last`, showWhen: 'No' },
      ],
    },
    {
      id: `${p}_challenges`,
      question: '6. Are you facing challenges in following the diet plan?',
      field: `${p}_challenges`,
      options: ['Yes', 'No'],
      detailFields: [{ label: 'Reason', field: `${p}_challenges_reason`, showWhen: 'Yes' }],
    },
    {
      id: `${p}_monitor`,
      question: '7. Are you monitoring your daily fluid intake?',
      field: `${p}_monitor`,
      options: ['Yes', 'No'],
      detailFields: [{ label: 'Reason', field: `${p}_monitor_reason`, showWhen: 'No' }],
    },
    {
      id: `${p}_water`,
      question: '8a. Water Intake over the past few days',
      field: `${p}_water`,
      options: ['Adequate', 'Increased', 'Decreased'],
    },
    {
      id: `${p}_urine`,
      question: '8b. Urine Output over the past few days',
      field: `${p}_urine`,
      options: ['Normal', 'Increased', 'Reduced'],
    },
    {
      id: `${p}_questions`,
      question: '9. Any question related to diet or lifestyle changes?',
      field: `${p}_questions`,
      options: ['Yes', 'No'],
      detailFields: [{ label: 'How can we help?', field: `${p}_help`, showWhen: 'Yes' }],
    },
    {
      id: `${p}_doctor`,
      question: '10. Have you visited your doctor recently for a follow-up?',
      field: `${p}_doctor`,
      options: ['Yes', 'No'],
      detailFields: [{ label: 'Reason', field: `${p}_doctor_reason`, showWhen: 'No' }],
    },
    {
      id: `${p}_yoga_remark`,
      question: '11. Yoga / Care Remarks',
      field: `${p}_yoga_remark`,
    },
    {
      id: `${p}_ae`,
      question: '12. AE REPORT?',
      field: `${p}_ae_report`,
      options: ['Yes', 'No'],
    },
  ];
}

export function getFollowupQuestions(day: FollowupDay): FollowupQuestionDef[] {
  switch (day) {
    case 3:
      return [
        {
          id: 'day3_meds',
          question: '1. Are you taking your prescribed medicines regularly and on time?',
          field: 'day3_meds',
          options: ['Yes', 'No'],
          detailFields: [{ label: 'Reason', field: 'day3_meds_reason', showWhen: 'No' }],
        },
        {
          id: 'day3_sugar',
          question: '2a. Monitoring Daily sugar levels as advised?',
          field: 'day3_sugar',
          options: ['Yes', 'No'],
          detailFields: [{ label: 'Reason', field: 'day3_sugar_reason', showWhen: 'No' }],
        },
        {
          id: 'day3_bp',
          question: '2b. Monitoring Blood pressure as advised?',
          field: 'day3_bp',
          options: ['Yes', 'No'],
          detailFields: [{ label: 'Reason', field: 'day3_bp_reason', showWhen: 'No' }],
        },
        {
          id: 'day3_fluid',
          question: '2c. Monitoring Fluid and salt intake as advised?',
          field: 'day3_fluid',
          options: ['Yes', 'No'],
          detailFields: [{ label: 'Reason', field: 'day3_fluid_reason', showWhen: 'No' }],
        },
        {
          id: 'day3_support',
          question:
            '3. Would you like us to arrange a yoga, physiotherapy, or dietitian call for support?',
          field: 'day3_support',
          options: ['Yoga', 'Physiotherapy', 'Dietitian', 'No'],
          multiSelect: true,
        },
        {
          id: 'day3_ae',
          question: '4. AE REPORT?',
          field: 'ae_report',
          options: ['Yes', 'No'],
        },
      ];
    case 7:
    case 45:
    case 90:
      return medsCheckQuestions(day);
    case 15:
    case 30:
      return stockAndFluidQuestions(day);
    case 60:
    case 120:
    case 150:
    case 180:
      return dietAndCareQuestions(day);
  }
}
