import { Ionicons } from '@expo/vector-icons';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { digitalApi, educatorApi } from '@/src/api/roles';
import { DropdownField } from '@/src/components/DropdownField';
import {
  buildPatientFormData,
  clearPatientDraft,
  enqueueOfflinePatient,
  isOnlineNow,
  loadPatientDraft,
  savePatientDraft,
  type PickedImage,
} from '@/src/offline/patientQueue';
import { BrandColors } from '@/src/theme/colors';
import { promptFileUpload } from '@/src/utils/filePicker';

interface PatientInquiryFormProps {
  mode: 'educator' | 'digital';
}

const YES_NO_OPTIONS = [
  { label: 'Yes', value: 'Yes' },
  { label: 'No', value: 'No' },
];

const YES_NO_NA_OPTIONS = [
  { label: 'Yes', value: 'Yes' },
  { label: 'No', value: 'No' },
  { label: 'N/A', value: 'na' },
];

function ChoiceField({
  label,
  required,
  options,
  value,
  onChange,
}: {
  label: string;
  required?: boolean;
  options: { label: string; value: string }[];
  value: string;
  onChange: (val: string) => void;
}) {
  return (
    <View style={styles.fieldGroup}>
      <Text style={styles.label}>
        {label} {required ? <Text style={styles.req}>*</Text> : null}
      </Text>
      <View style={styles.chipRow}>
        {options.map((opt) => {
          const active = value === opt.value;
          return (
            <Pressable
              key={opt.value}
              style={[styles.chip, active && styles.chipActive]}
              onPress={() => onChange(opt.value)}
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>
                {opt.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

function YesNoField({
  label,
  required,
  value,
  onChange,
}: {
  label: string;
  required?: boolean;
  value: string;
  onChange: (val: string) => void;
}) {
  return (
    <ChoiceField
      label={label}
      required={required}
      options={YES_NO_OPTIONS}
      value={value}
      onChange={onChange}
    />
  );
}

const INITIAL_FIELDS = (): Record<string, string> => ({
  patient_type: 'New',
  hcp_name: '',
  msl_code: '',
  state: '',
  city: '',
  speciality: '',
  campId: '',
  patient_name: '',
  age: '',
  mobile_number: '',
  gender: 'male',
  ciplaBrandPrescribed: 'Yes',
  prescription_available: 'Yes',
  prescribedselect: '',
  patientEnrolled: 'Yes',
  patient_kit_enrolled: '',
  date_of_discharge: new Date().toISOString().slice(0, 10),
  blood_pressure: '',
  urea: '',
  lv_ef: '',
  heart_rate: '',
  nt_pro_bnp: '',
  egfr: '',
  potassium: '',
  sodium: '',
  uric_acid: '',
  creatinine: '',
  crp: '',
  uacr: '',
  iron: '',
  hb: '',
  ldl: '',
  hdl: '',
  triglycerid: '',
  total_cholesterol: '',
  hba1c: '',
  sgot: '',
  sgpt: '',
  vit_d: '',
  t3: '',
  t4: '',
  hypertension_angina_ckd: '',
  anti_diabetic_therapy: '',
  sglt2_inhibitors: '',
  weight: '',
  height: '',
  waist_circumference_remark: '',
  arni: '',
  arni_remark: '',
  b_blockers: '',
  b_blockers_remark: '',
  mra: '',
  mra_remark: '',
  vaccination: 'na',
  influenza: 'na',
  pneumococcal: 'na',
  cardiac_rehab: 'na',
  nsaids_use: 'na',
  patient_kit_given: 'na',
  exercise_30mins: 'No',
  food_habits: 'Vegetarian',
  sedentary_hours: '≤8 hours',
  breakfast_days: '≤4 days',
  type_2_dm: 'No',
  hypertension: 'No',
  dyslipidemia: 'No',
  pco: 'No',
  knee_pain: 'No',
  asthma: 'No',
  adl_bathing: 'No',
  adl_dressing: 'No',
  adl_walking: 'No',
  adl_toileting: 'No',
  remark: '',
});

export function PatientInquiryForm({ mode }: PatientInquiryFormProps) {
  const router = useRouter();
  const queryClient = useQueryClient();

  const [step, setStep] = useState(0);
  const [fields, setFields] = useState<Record<string, string>>(INITIAL_FIELDS);
  const [selectedMedicines, setSelectedMedicines] = useState<string[]>([]);
  const [selectedCompetitors, setSelectedCompetitors] = useState<string[]>(['N/A']);
  const [prescriptions, setPrescriptions] = useState<PickedImage[]>([]);
  const [consentForm, setConsentForm] = useState<PickedImage | null>(null);
  const [purchaseBill, setPurchaseBill] = useState<PickedImage | null>(null);
  const [draftRestored, setDraftRestored] = useState(false);
  const [draftHydrated, setDraftHydrated] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const setField = (key: string, value: string) => {
    setFields((prev) => ({ ...prev, [key]: value }));
  };

  // Restore partial draft on mount
  useEffect(() => {
    let active = true;
    loadPatientDraft(mode)
      .then((draft) => {
        if (!active || !draft) return;
        setStep(draft.step ?? 0);
        setFields((prev) => ({ ...prev, ...(draft.fields || {}) }));
        setSelectedMedicines(draft.selectedMedicines || []);
        setSelectedCompetitors(draft.selectedCompetitors || ['N/A']);
        setPrescriptions(draft.prescriptions || []);
        setConsentForm(draft.consentForm || null);
        setPurchaseBill(draft.purchaseBill || null);
        setDraftRestored(true);
      })
      .finally(() => {
        if (active) setDraftHydrated(true);
      });
    return () => {
      active = false;
    };
  }, [mode]);

  // Lookups
  const { data: doctors = [] } = useQuery({
    queryKey: [mode, 'hcp-names'],
    queryFn: mode === 'educator' ? educatorApi.getHcpNames : digitalApi.getHcpNames,
  });

  const { data: medicines = [] } = useQuery({
    queryKey: [mode, 'medicines'],
    queryFn: mode === 'educator' ? educatorApi.getMedicines : digitalApi.getMedicines,
  });

  const { data: competitors = [] } = useQuery({
    queryKey: [mode, 'competitors'],
    queryFn: mode === 'educator' ? educatorApi.getCompetitors : digitalApi.getCompetitors,
  });

  const { data: campData } = useQuery({
    queryKey: ['educator', 'camp-id'],
    queryFn: educatorApi.getCampId,
    enabled: mode === 'educator',
  });

  useEffect(() => {
    if (campData?.camp_id && !fields.campId) {
      setField('campId', String(campData.camp_id));
    }
  }, [campData, fields.campId]);

  // Auto-fill HCL Details when HCP changes
  useEffect(() => {
    if (!fields.hcp_name) return;
    let active = true;
    const req =
      mode === 'educator'
        ? educatorApi.getPatientHclDetails(fields.hcp_name)
        : digitalApi.getPatientHclDetails(fields.hcp_name);
    req
      .then((res) => {
        if (!active) return;
        const hcp = Array.isArray(res?.data) ? res.data[0] : res;
        if (hcp) {
          setFields((prev) => ({
            ...prev,
            msl_code: hcp.msl_code || '',
            city: hcp.city || '',
            state: hcp.state || '',
            speciality: hcp.speciality || '',
          }));
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [fields.hcp_name, mode]);

  // Auto BMI & Waist-to-Height Ratio
  const bmi = useMemo(() => {
    const h = parseFloat(fields.height);
    const w = parseFloat(fields.weight);
    if (!h || !w || h <= 0 || w <= 0) return '';
    const hm = h / 100;
    return (w / (hm * hm)).toFixed(2);
  }, [fields.height, fields.weight]);

  const waistToHeightRatio = useMemo(() => {
    const h = parseFloat(fields.height);
    const waist = parseFloat(fields.waist_circumference_remark);
    if (!h || !waist || h <= 0) return '';
    return (waist / h).toFixed(2);
  }, [fields.height, fields.waist_circumference_remark]);

  // Web conditional visibility flags
  const ciplaPrescribed = fields.ciplaBrandPrescribed;
  const prescriptionAvailable = fields.prescription_available;
  const patientEnrolled = fields.patientEnrolled;

  const showPrescribedReason =
    ciplaPrescribed === 'Yes' && prescriptionAvailable === 'No';
  const showPurchaseBill =
    showPrescribedReason && fields.prescribedselect === 'Purchase Bill Available';
  const showPatientKit = patientEnrolled === 'No' && ciplaPrescribed === 'Yes';
  const showConsentForm =
    patientEnrolled === 'Yes' &&
    ciplaPrescribed === 'Yes' &&
    prescriptionAvailable === 'Yes';
  const showPrescriptionUpload =
    (patientEnrolled === 'Yes' &&
      ciplaPrescribed === 'Yes' &&
      prescriptionAvailable === 'Yes') ||
    (patientEnrolled === 'No' &&
      ciplaPrescribed === 'Yes' &&
      (prescriptionAvailable === 'Yes' || fields.patient_kit_enrolled === 'Yes'));
  const showMedicine = ciplaPrescribed === 'Yes';
  const showCardioSection =
    ciplaPrescribed === 'Yes' && prescriptionAvailable === 'Yes';

  const pages = useMemo(() => {
    const list = [
      { key: 'hcp', title: 'Patient Type & HCP' },
      { key: 'patient', title: 'Patient & Uploads' },
    ];
    if (showCardioSection) {
      list.push({ key: 'cardio', title: 'Cardio Details' });
    }
    list.push({ key: 'medication', title: 'Medication & Lifestyle' });
    list.push({ key: 'review', title: 'Review & Submit' });
    return list;
  }, [showCardioSection]);

  const currentPage = pages[Math.min(step, pages.length - 1)];

  // Continuous debounced auto-save so mid-entry app close never loses data
  useEffect(() => {
    if (!draftHydrated) return;
    const timer = setTimeout(() => {
      void savePatientDraft(mode, {
        step,
        fields: {
          ...fields,
          bmi,
          waist_to_height_ratio: waistToHeightRatio,
        },
        selectedMedicines,
        selectedCompetitors,
        prescriptions,
        consentForm,
        purchaseBill,
        updatedAt: new Date().toISOString(),
      });
    }, 350);

    return () => clearTimeout(timer);
  }, [
    draftHydrated,
    mode,
    step,
    fields,
    bmi,
    waistToHeightRatio,
    selectedMedicines,
    selectedCompetitors,
    prescriptions,
    consentForm,
    purchaseBill,
  ]);

  const persistDraft = async (targetStep: number, silent = true) => {
    await savePatientDraft(mode, {
      step: targetStep,
      fields: {
        ...fields,
        bmi,
        waist_to_height_ratio: waistToHeightRatio,
      },
      selectedMedicines,
      selectedCompetitors,
      prescriptions,
      consentForm,
      purchaseBill,
      updatedAt: new Date().toISOString(),
    });
    if (!silent) {
      Alert.alert('Draft Saved', 'Your partial patient details are saved locally.');
    }
  };

  const handleResetDraft = async () => {
    await clearPatientDraft(mode);
    setFields(INITIAL_FIELDS());
    setSelectedMedicines([]);
    setSelectedCompetitors(['N/A']);
    setPrescriptions([]);
    setConsentForm(null);
    setPurchaseBill(null);
    setDraftRestored(false);
    setStep(0);
  };

  const validateCurrentPage = (): boolean => {
    if (currentPage.key === 'hcp') {
      if (!fields.hcp_name) {
        Alert.alert('Validation', 'Please select an HCP (Doctor).');
        return false;
      }
    }
    if (currentPage.key === 'patient') {
      if (!fields.patient_name.trim() || !/^\d{10}$/.test(fields.mobile_number.trim())) {
        Alert.alert(
          'Validation',
          'Enter patient name and a valid 10-digit mobile number.'
        );
        return false;
      }
      if (!fields.age.trim()) {
        Alert.alert('Validation', 'Please select patient age.');
        return false;
      }
      if (showPrescribedReason && !fields.prescribedselect) {
        Alert.alert(
          'Validation',
          'Select a Cipla Brand Prescribed option since prescription is not available.'
        );
        return false;
      }
      if (showPatientKit && !fields.patient_kit_enrolled) {
        Alert.alert('Validation', 'Please select Kit Enrolled.');
        return false;
      }
      if (showConsentForm) {
        if (prescriptions.length === 0) {
          Alert.alert('Validation', 'Please upload Prescription.');
          return false;
        }
        if (!consentForm) {
          Alert.alert('Validation', 'Please upload Consent Form.');
          return false;
        }
      }
    }
    return true;
  };

  const goNext = async () => {
    if (!validateCurrentPage()) return;
    const next = Math.min(step + 1, pages.length - 1);
    await persistDraft(next, true);
    setStep(next);
  };

  const goPrev = async () => {
    const prev = Math.max(step - 1, 0);
    await persistDraft(prev, true);
    setStep(prev);
  };

  const pickImage = (target: 'prescription' | 'consent' | 'bill') => {
    const title =
      target === 'prescription'
        ? 'Upload Prescription'
        : target === 'consent'
          ? 'Upload Consent Form'
          : 'Upload Purchase Bill';

    promptFileUpload({
      title,
      multiple: target === 'prescription',
      onPicked: (files) => {
        if (target === 'prescription') setPrescriptions((p) => [...p, ...files]);
        else if (target === 'consent') setConsentForm(files[0]);
        else setPurchaseBill(files[0]);
      },
    });
  };

  const handleSubmit = async () => {
    const finalFields: Record<string, string> = {
      ...fields,
      bmi,
      waist_to_height_ratio: waistToHeightRatio,
    };
    if (!showPatientKit) delete finalFields.patient_kit_enrolled;
    if (!showPrescribedReason) delete finalFields.prescribedselect;

    const payload = {
      mode,
      fields: finalFields,
      selectedMedicines: showMedicine ? selectedMedicines : [],
      selectedCompetitors,
      prescriptions: showPrescriptionUpload ? prescriptions : [],
      consentForm: showConsentForm ? consentForm : null,
      purchaseBill: showPurchaseBill ? purchaseBill : null,
    };

    setSubmitting(true);
    try {
      const online = await isOnlineNow();
      if (!online) {
        await enqueueOfflinePatient(payload);
        await clearPatientDraft(mode);
        Alert.alert(
          'Saved Offline',
          'No internet connection. Patient details are stored on your device and will auto-sync when internet connects.'
        );
        router.back();
        return;
      }

      const formData = buildPatientFormData(payload);
      const res =
        mode === 'educator'
          ? await educatorApi.createPatientInquiry(formData)
          : await digitalApi.createPatientInquiry(formData);

      await clearPatientDraft(mode);
      Alert.alert('Success', res?.message || 'Patient information submitted.');
      void queryClient.invalidateQueries({ queryKey: [mode, 'patients'] });
      router.back();
    } catch (err: any) {
      if (!err?.response) {
        await enqueueOfflinePatient(payload);
        await clearPatientDraft(mode);
        Alert.alert(
          'Saved Offline',
          'Network error occurred. Patient details are queued offline and will sync automatically when connected.'
        );
        router.back();
        return;
      }
      Alert.alert(
        'Submission Failed',
        err?.response?.data?.message || 'Unable to submit patient inquiry.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const ageOptions = useMemo(() => {
    const items = Array.from({ length: 100 }, (_, i) => ({
      label: String(i + 1),
      value: String(i + 1),
    }));
    items.push({ label: '100+', value: '100+' });
    return items;
  }, []);

  const doctorOptions = useMemo(
    () => doctors.map((d) => ({ label: d.name, value: String(d.id) })),
    [doctors]
  );

  const medicineOptions = useMemo(
    () => medicines.map((m) => ({ label: m, value: m })),
    [medicines]
  );

  const competitorOptions = useMemo(
    () =>
      Array.from(new Set(['N/A', ...competitors])).map((c) => ({
        label: c,
        value: c,
      })),
    [competitors]
  );

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 96 : 24}
    >
      {/* Step Header & Progress */}
      <View style={styles.stepHeader}>
        <View style={styles.stepTopRow}>
          <Text style={styles.stepCounter}>
            Step {step + 1} of {pages.length}: {currentPage.title}
          </Text>
          <View style={styles.draftActions}>
            <Pressable
              style={styles.draftBtn}
              onPress={() => void persistDraft(step, false)}
            >
              <Ionicons name="save-outline" size={14} color={BrandColors.navy} />
              <Text style={styles.draftBtnText}>Save Draft</Text>
            </Pressable>
            {draftRestored && (
              <Pressable onPress={() => void handleResetDraft()}>
                <Text style={styles.clearDraftText}>Clear</Text>
              </Pressable>
            )}
          </View>
        </View>
        <View style={styles.progressTrack}>
          <View
            style={[
              styles.progressFill,
              { width: `${((step + 1) / pages.length) * 100}%` },
            ]}
          />
        </View>
        {draftRestored && (
          <View style={styles.draftBanner}>
            <Ionicons name="time-outline" size={14} color={BrandColors.navy} />
            <Text style={styles.draftBannerText}>
              Resumed where you left off
            </Text>
          </View>
        )}
      </View>

      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
      >
        {currentPage.key === 'hcp' && (
          <View style={styles.sectionCard}>
            <Text style={styles.sectionHeader}>Patient Type &amp; HCP Details</Text>
            <DropdownField
              label="Patient Type"
              required
              options={[
                { label: 'New', value: 'New' },
                { label: 'Follow Up', value: 'Follow Up' },
              ]}
              value={fields.patient_type}
              onChange={(v) => setField('patient_type', v)}
            />
            <DropdownField
              label="HCP Name (Doctor)"
              required
              searchable
              placeholder="-- Select Doctor --"
              options={doctorOptions}
              value={fields.hcp_name}
              onChange={(v) => setField('hcp_name', v)}
            />
            <TextInput
              style={styles.input}
              placeholder="MSL Code"
              value={fields.msl_code}
              onChangeText={(v) => setField('msl_code', v)}
            />
            <View style={styles.row}>
              <TextInput
                style={[styles.input, styles.half]}
                placeholder="State"
                value={fields.state}
                onChangeText={(v) => setField('state', v)}
              />
              <TextInput
                style={[styles.input, styles.half]}
                placeholder="City"
                value={fields.city}
                onChangeText={(v) => setField('city', v)}
              />
            </View>
            <DropdownField
              label="Speciality"
              placeholder="-- Select Speciality --"
              options={[
                { label: 'Obesity', value: 'Obesity' },
                { label: 'Heart', value: 'Heart' },
                ...(fields.speciality &&
                !['Obesity', 'Heart'].includes(fields.speciality)
                  ? [{ label: fields.speciality, value: fields.speciality }]
                  : []),
              ]}
              value={fields.speciality}
              onChange={(v) => setField('speciality', v)}
            />
          </View>
        )}

        {currentPage.key === 'patient' && (
          <View style={styles.sectionCard}>
            <Text style={styles.sectionHeader}>Patient Details &amp; Uploads</Text>
            <TextInput
              style={styles.input}
              placeholder="Patient Name *"
              maxLength={50}
              value={fields.patient_name}
              onChangeText={(v) => setField('patient_name', v)}
            />
            <TextInput
              style={styles.input}
              placeholder="Mobile Number (10 digits) *"
              keyboardType="numeric"
              maxLength={10}
              value={fields.mobile_number}
              onChangeText={(v) => setField('mobile_number', v)}
            />
            <DropdownField
              label="Age"
              required
              searchable
              placeholder="-- Select Age --"
              options={ageOptions}
              value={fields.age}
              onChange={(v) => setField('age', v)}
            />
            <DropdownField
              label="Gender"
              required
              options={[
                { label: 'Male', value: 'male' },
                { label: 'Female', value: 'female' },
              ]}
              value={fields.gender}
              onChange={(v) => setField('gender', v)}
            />

            <YesNoField
              label="Cipla Brand Prescribed"
              required
              value={fields.ciplaBrandPrescribed}
              onChange={(v) => setField('ciplaBrandPrescribed', v)}
            />
            <YesNoField
              label="Prescription Available"
              required
              value={fields.prescription_available}
              onChange={(v) => setField('prescription_available', v)}
            />

            {showPrescribedReason && (
              <DropdownField
                label="Cipla Brand Prescribed Option"
                required
                placeholder="Select an Option"
                options={[
                  { label: 'Purchase Bill Available', value: 'Purchase Bill Available' },
                  {
                    label: 'Observed Only Cipla Brand',
                    value: 'Observed Only Cipla Brand',
                  },
                ]}
                value={fields.prescribedselect}
                onChange={(v) => setField('prescribedselect', v)}
              />
            )}

            {showPurchaseBill && (
              <View style={styles.uploadGroup}>
                <Pressable
                  style={styles.uploadBtn}
                  onPress={() => void pickImage('bill')}
                >
                  <Text style={styles.uploadBtnText}>
                    {purchaseBill
                      ? `Bill: ${purchaseBill.name}`
                      : '+ Upload Purchase Bill'}
                  </Text>
                </Pressable>
                {purchaseBill && (
                  <ImagePreviewRow
                    images={[purchaseBill]}
                    onRemove={() => setPurchaseBill(null)}
                  />
                )}
              </View>
            )}

            <YesNoField
              label="Patient Enrolled"
              required
              value={fields.patientEnrolled}
              onChange={(v) => setField('patientEnrolled', v)}
            />

            {showPatientKit && (
              <YesNoField
                label="Kit Enrolled"
                required
                value={fields.patient_kit_enrolled}
                onChange={(v) => setField('patient_kit_enrolled', v)}
              />
            )}

            {showPrescriptionUpload && (
              <View style={styles.uploadGroup}>
                <Pressable
                  style={styles.uploadBtn}
                  onPress={() => void pickImage('prescription')}
                >
                  <Text style={styles.uploadBtnText}>
                    + Upload Prescription ({prescriptions.length} selected)
                  </Text>
                </Pressable>
                {prescriptions.length > 0 && (
                  <ImagePreviewRow
                    images={prescriptions}
                    onRemove={(idx) =>
                      setPrescriptions((prev) => prev.filter((_, i) => i !== idx))
                    }
                  />
                )}
              </View>
            )}

            {showConsentForm && (
              <View style={styles.uploadGroup}>
                <Pressable
                  style={styles.uploadBtn}
                  onPress={() => void pickImage('consent')}
                >
                  <Text style={styles.uploadBtnText}>
                    {consentForm
                      ? `Consent: ${consentForm.name}`
                      : '+ Upload Consent Form *'}
                  </Text>
                </Pressable>
                {consentForm && (
                  <ImagePreviewRow
                    images={[consentForm]}
                    onRemove={() => setConsentForm(null)}
                  />
                )}
              </View>
            )}

            {showMedicine && (
              <DropdownField
                mode="multi"
                label="Medicine"
                required
                searchable
                placeholder="-- Select Medicine --"
                options={medicineOptions}
                values={selectedMedicines}
                onChange={setSelectedMedicines}
              />
            )}

            <DropdownField
              mode="multi"
              label="Competitor"
              required
              searchable
              placeholder="-- Select Competitor --"
              options={competitorOptions}
              values={selectedCompetitors}
              onChange={setSelectedCompetitors}
            />
          </View>
        )}

        {currentPage.key === 'cardio' && (
          <View style={styles.sectionCard}>
            <Text style={styles.sectionHeader}>Cardio Details</Text>
            <InputPair
              left={{ key: 'date_of_discharge', placeholder: 'Date of Discharge' }}
              right={{ key: 'blood_pressure', placeholder: 'Blood Pressure * (mm Hg)' }}
              fields={fields}
              setField={setField}
            />
            <InputPair
              left={{ key: 'urea', placeholder: 'Urea (mg/dL)' }}
              right={{ key: 'lv_ef', placeholder: 'LV EF (%)' }}
              fields={fields}
              setField={setField}
            />
            <InputPair
              left={{ key: 'heart_rate', placeholder: 'Heart Rate * (bpm)' }}
              right={{ key: 'nt_pro_bnp', placeholder: 'NT Pro BNP (pg/mL)' }}
              fields={fields}
              setField={setField}
            />
            <InputPair
              left={{ key: 'egfr', placeholder: 'eGFR (mL/min/1.73m2)' }}
              right={{ key: 'potassium', placeholder: 'Potassium * (mmol/L)' }}
              fields={fields}
              setField={setField}
            />
            <InputPair
              left={{ key: 'sodium', placeholder: 'Sodium * (mmol/L)' }}
              right={{ key: 'uric_acid', placeholder: 'Uric Acid (mg/dL)' }}
              fields={fields}
              setField={setField}
            />
            <InputPair
              left={{ key: 'creatinine', placeholder: 'Creatinine (mg/dL)' }}
              right={{ key: 'crp', placeholder: 'CRP (mg/L)' }}
              fields={fields}
              setField={setField}
            />
            <InputPair
              left={{ key: 'uacr', placeholder: 'UACR (mg/g)' }}
              right={{ key: 'iron', placeholder: 'Iron (mcg/dL)' }}
              fields={fields}
              setField={setField}
            />
            <InputPair
              left={{ key: 'hb', placeholder: 'HB (g/dL)' }}
              right={{ key: 'ldl', placeholder: 'LDL (mg/dL)' }}
              fields={fields}
              setField={setField}
            />
            <InputPair
              left={{ key: 'hdl', placeholder: 'HDL (mg/dL)' }}
              right={{ key: 'triglycerid', placeholder: 'Triglycerides * (mg/dL)' }}
              fields={fields}
              setField={setField}
            />
            <InputPair
              left={{ key: 'total_cholesterol', placeholder: 'Total Cholesterol * (mg/dL)' }}
              right={{ key: 'hba1c', placeholder: 'HBA1c * (%)' }}
              fields={fields}
              setField={setField}
            />
            <InputPair
              left={{ key: 'sgot', placeholder: 'SGOT (U/L)' }}
              right={{ key: 'sgpt', placeholder: 'SGPT (U/L)' }}
              fields={fields}
              setField={setField}
            />
            <InputPair
              left={{ key: 'vit_d', placeholder: 'VIT D (ng/mL)' }}
              right={{ key: 't3', placeholder: 'T3 (ng/mL)' }}
              fields={fields}
              setField={setField}
            />
            <TextInput
              style={styles.input}
              placeholder="T4 (ng/mL)"
              value={fields.t4}
              onChangeText={(v) => setField('t4', v)}
            />
            <DropdownField
              label="Hypertension, Angina, CKD"
              required
              placeholder="-- Select --"
              options={[
                { label: 'Vericiguat', value: 'Vericiguat' },
                { label: 'CCBs', value: 'CCBs' },
                { label: 'Diuretics', value: 'Diuretics' },
                { label: 'Nitrates', value: 'Nitrates' },
                { label: 'Trimetazidine', value: 'Trimetazidine' },
                { label: 'Other', value: 'Other' },
              ]}
              value={fields.hypertension_angina_ckd}
              onChange={(v) => setField('hypertension_angina_ckd', v)}
            />
            <TextInput
              style={styles.input}
              placeholder="Anti Diabetic Therapy (Optional)"
              value={fields.anti_diabetic_therapy}
              onChangeText={(v) => setField('anti_diabetic_therapy', v)}
            />
          </View>
        )}

        {currentPage.key === 'medication' && (
          <View style={styles.sectionCard}>
            <Text style={styles.sectionHeader}>Medication</Text>
            <DropdownField
              label="ARNI"
              placeholder="-- Select --"
              options={[
                { label: 'Sacubitril/Valsartan', value: 'sacubitrilOrvalsartan' },
                { label: 'Remark', value: 'remark' },
              ]}
              value={fields.arni}
              onChange={(v) => setField('arni', v)}
            />
            {fields.arni === 'remark' && (
              <TextInput
                style={styles.input}
                placeholder="ARNI Remark"
                maxLength={50}
                value={fields.arni_remark}
                onChangeText={(v) => setField('arni_remark', v)}
              />
            )}

            <DropdownField
              label="B Blockers"
              placeholder="-- Select --"
              options={[
                { label: 'Metoprolol', value: 'metoprolol' },
                { label: 'Bisoprolol', value: 'bisoprolol' },
                { label: 'Remark', value: 'remark' },
              ]}
              value={fields.b_blockers}
              onChange={(v) => setField('b_blockers', v)}
            />
            {fields.b_blockers === 'remark' && (
              <TextInput
                style={styles.input}
                placeholder="B Blockers Remark"
                maxLength={50}
                value={fields.b_blockers_remark}
                onChangeText={(v) => setField('b_blockers_remark', v)}
              />
            )}

            <DropdownField
              label="MRA"
              placeholder="-- Select --"
              options={[
                { label: 'Torsemide + Eplerenone', value: 'torsemideAndeplerenone' },
                {
                  label: 'Torsemide + Spironolactone',
                  value: 'torsemideAndspironolactone',
                },
                { label: 'Eplerenone', value: 'eplerenone' },
                { label: 'Remark', value: 'remark' },
              ]}
              value={fields.mra}
              onChange={(v) => setField('mra', v)}
            />
            {fields.mra === 'remark' && (
              <TextInput
                style={styles.input}
                placeholder="MRA Remark"
                maxLength={50}
                value={fields.mra_remark}
                onChangeText={(v) => setField('mra_remark', v)}
              />
            )}

            <DropdownField
              label="SGLT2 Inhibitors"
              placeholder="-- Select --"
              options={[
                { label: 'Empagliflozin', value: 'Empagliflozin' },
                { label: 'Dapagliflozin', value: 'Dapagliflozin' },
                { label: 'Other', value: 'Other' },
              ]}
              value={fields.sglt2_inhibitors}
              onChange={(v) => setField('sglt2_inhibitors', v)}
            />

            {[
              ['vaccination', 'Vaccination'],
              ['influenza', 'Influenza'],
              ['pneumococcal', 'Pneumococcal'],
              ['cardiac_rehab', 'Suitable for cardiac rehab'],
              ['nsaids_use', 'Use of NSAIDs (elderly)'],
              ['patient_kit_given', 'Patient kit given'],
            ].map(([key, label]) => (
              <ChoiceField
                key={key}
                label={label}
                options={YES_NO_NA_OPTIONS}
                value={fields[key]}
                onChange={(v) => setField(key, v)}
              />
            ))}

            <TextInput
              style={styles.input}
              placeholder="Any remark (Enter any remark)"
              value={fields.remark}
              onChangeText={(v) => setField('remark', v)}
            />

            <Text style={[styles.sectionHeader, { marginTop: 8 }]}>
              Anthropometry
            </Text>
            <InputPair
              left={{ key: 'weight', placeholder: 'Weight (kg)' }}
              right={{ key: 'height', placeholder: 'Height (cm)' }}
              fields={fields}
              setField={setField}
            />
            <View style={styles.row}>
              <TextInput
                style={[styles.input, styles.half]}
                placeholder="Waist Circumference (cm)"
                keyboardType="numeric"
                value={fields.waist_circumference_remark}
                onChangeText={(v) => setField('waist_circumference_remark', v)}
              />
              <View style={[styles.calcBox, styles.half]}>
                <Text style={styles.calcText}>
                  BMI: {bmi || '-'} | WHtR: {waistToHeightRatio || '-'}
                </Text>
              </View>
            </View>

            <Text style={[styles.sectionHeader, { marginTop: 8 }]}>
              Past History
            </Text>
            {[
              ['type_2_dm', 'Type 2 DM'],
              ['hypertension', 'Hypertension'],
              ['dyslipidemia', 'Dyslipidemia'],
              ['pco', 'PCO'],
              ['knee_pain', 'Knee pain (Osteoarthritis)'],
              ['asthma', 'Asthma'],
            ].map(([key, label]) => (
              <YesNoField
                key={key}
                label={label}
                required
                value={fields[key]}
                onChange={(v) => setField(key, v)}
              />
            ))}

            <Text style={[styles.sectionHeader, { marginTop: 8 }]}>
              Daily Activity Limitation
            </Text>
            {[
              ['adl_bathing', 'Bathing'],
              ['adl_dressing', 'Dressing'],
              ['adl_walking', 'Walking'],
              ['adl_toileting', 'Toileting'],
            ].map(([key, label]) => (
              <YesNoField
                key={key}
                label={label}
                required
                value={fields[key]}
                onChange={(v) => setField(key, v)}
              />
            ))}

            <Text style={[styles.sectionHeader, { marginTop: 8 }]}>
              Lifestyle
            </Text>
            <ChoiceField
              label="Exercise (30mins/day)"
              options={[
                { label: 'YES', value: 'Yes' },
                { label: 'No', value: 'No' },
              ]}
              value={fields.exercise_30mins}
              onChange={(v) => setField('exercise_30mins', v)}
            />
            <ChoiceField
              label="Food habits"
              options={[
                { label: 'Vegetarian', value: 'Vegetarian' },
                { label: 'Non-vegetarian', value: 'Non-vegetarian' },
              ]}
              value={fields.food_habits}
              onChange={(v) => setField('food_habits', v)}
            />
            <ChoiceField
              label="Having Breakfast/week"
              options={[
                { label: '≤4 days', value: '≤4 days' },
                { label: '>4 days', value: '>4 days' },
              ]}
              value={fields.breakfast_days}
              onChange={(v) => setField('breakfast_days', v)}
            />
            <ChoiceField
              label="Sedentary hours/day"
              options={[
                { label: '≤8 hours', value: '≤8 hours' },
                { label: '>8 hours', value: '>8 hours' },
              ]}
              value={fields.sedentary_hours}
              onChange={(v) => setField('sedentary_hours', v)}
            />
          </View>
        )}

        {currentPage.key === 'review' && (
          <View style={{ gap: 12 }}>
            <ReviewSection
              title="1. Patient Type & HCP Details"
              onEdit={() => setStep(0)}
              rows={[
                ['Patient Type', fields.patient_type],
                [
                  'HCP Name (Doctor)',
                  doctors.find((d) => String(d.id) === fields.hcp_name)?.name ||
                    fields.hcp_name,
                ],
                ['MSL Code', fields.msl_code],
                ['State', fields.state],
                ['City', fields.city],
                ['Speciality', fields.speciality],
                ['Camp ID', fields.campId],
              ]}
            />

            <ReviewSection
              title="2. Patient Details & Uploads"
              onEdit={() => setStep(1)}
              rows={[
                ['Patient Name', fields.patient_name],
                ['Mobile Number', fields.mobile_number],
                ['Age', fields.age],
                ['Gender', fields.gender],
                ['Cipla Brand Prescribed', fields.ciplaBrandPrescribed],
                ['Prescription Available', fields.prescription_available],
                ['Prescribed Option', fields.prescribedselect],
                ['Patient Enrolled', fields.patientEnrolled],
                ['Kit Enrolled', fields.patient_kit_enrolled],
                ['Medicines', showMedicine ? selectedMedicines.join(', ') : ''],
                ['Competitors', selectedCompetitors.join(', ')],
                [
                  'Prescription Files',
                  prescriptions.length > 0
                    ? prescriptions.map((p) => p.name).join(', ')
                    : '',
                ],
                ['Consent Form', consentForm?.name || ''],
                ['Purchase Bill', purchaseBill?.name || ''],
              ]}
            >
              {(prescriptions.length > 0 || consentForm || purchaseBill) && (
                <ImagePreviewRow
                  images={[
                    ...prescriptions,
                    ...(consentForm ? [consentForm] : []),
                    ...(purchaseBill ? [purchaseBill] : []),
                  ]}
                />
              )}
            </ReviewSection>

            {showCardioSection && (
              <ReviewSection
                title="3. Cardio Details"
                onEdit={() =>
                  setStep(pages.findIndex((p) => p.key === 'cardio'))
                }
                rows={[
                  ['Date of Discharge', fields.date_of_discharge],
                  ['Blood Pressure', fields.blood_pressure],
                  ['Urea', fields.urea],
                  ['LV EF', fields.lv_ef],
                  ['Heart Rate', fields.heart_rate],
                  ['NT Pro BNP', fields.nt_pro_bnp],
                  ['eGFR', fields.egfr],
                  ['Potassium', fields.potassium],
                  ['Sodium', fields.sodium],
                  ['Uric Acid', fields.uric_acid],
                  ['Creatinine', fields.creatinine],
                  ['CRP', fields.crp],
                  ['UACR', fields.uacr],
                  ['Iron', fields.iron],
                  ['HB', fields.hb],
                  ['LDL', fields.ldl],
                  ['HDL', fields.hdl],
                  ['Triglycerides', fields.triglycerid],
                  ['Total Cholesterol', fields.total_cholesterol],
                  ['HBA1c', fields.hba1c],
                  ['SGOT', fields.sgot],
                  ['SGPT', fields.sgpt],
                  ['VIT D', fields.vit_d],
                  ['T3', fields.t3],
                  ['T4', fields.t4],
                  ['Hypertension, Angina, CKD', fields.hypertension_angina_ckd],
                  ['Anti Diabetic Therapy', fields.anti_diabetic_therapy],
                ]}
              />
            )}

            <ReviewSection
              title={`${showCardioSection ? '4' : '3'}. Medication, History & Lifestyle`}
              onEdit={() =>
                setStep(pages.findIndex((p) => p.key === 'medication'))
              }
              rows={[
                ['ARNI', fields.arni],
                ['ARNI Remark', fields.arni_remark],
                ['B Blockers', fields.b_blockers],
                ['B Blockers Remark', fields.b_blockers_remark],
                ['MRA', fields.mra],
                ['MRA Remark', fields.mra_remark],
                ['SGLT2 Inhibitors', fields.sglt2_inhibitors],
                ['Vaccination', fields.vaccination],
                ['Influenza', fields.influenza],
                ['Pneumococcal', fields.pneumococcal],
                ['Cardiac Rehab', fields.cardiac_rehab],
                ['NSAIDs Use (elderly)', fields.nsaids_use],
                ['Patient Kit Given', fields.patient_kit_given],
                ['Any Remark', fields.remark],
                ['Weight (kg)', fields.weight],
                ['Height (cm)', fields.height],
                ['Waist Circumference (cm)', fields.waist_circumference_remark],
                ['BMI', bmi],
                ['Waist-to-Height Ratio', waistToHeightRatio],
                ['Type 2 DM', fields.type_2_dm],
                ['Hypertension', fields.hypertension],
                ['Dyslipidemia', fields.dyslipidemia],
                ['PCO', fields.pco],
                ['Knee Pain', fields.knee_pain],
                ['Asthma', fields.asthma],
                ['ADL: Bathing', fields.adl_bathing],
                ['ADL: Dressing', fields.adl_dressing],
                ['ADL: Walking', fields.adl_walking],
                ['ADL: Toileting', fields.adl_toileting],
                ['Exercise (30mins/day)', fields.exercise_30mins],
                ['Food Habits', fields.food_habits],
                ['Breakfast / Week', fields.breakfast_days],
                ['Sedentary Hours / Day', fields.sedentary_hours],
              ]}
            />
          </View>
        )}
      </ScrollView>

      {/* Wizard Footer */}
      <View style={styles.footer}>
        {step > 0 ? (
          <Pressable style={styles.prevBtn} onPress={() => void goPrev()}>
            <Ionicons name="arrow-back" size={16} color={BrandColors.navy} />
            <Text style={styles.prevText}>Previous</Text>
          </Pressable>
        ) : (
          <View style={{ flex: 1 }} />
        )}

        {step < pages.length - 1 ? (
          <Pressable style={styles.nextBtn} onPress={() => void goNext()}>
            <Text style={styles.nextText}>Next</Text>
            <Ionicons name="arrow-forward" size={16} color="#ffffff" />
          </Pressable>
        ) : (
          <Pressable
            style={styles.submitBtn}
            onPress={() => void handleSubmit()}
            disabled={submitting}
          >
            {submitting ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <Text style={styles.nextText}>Submit Patient</Text>
            )}
          </Pressable>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

function InputPair({
  left,
  right,
  fields,
  setField,
}: {
  left: { key: string; placeholder: string };
  right: { key: string; placeholder: string };
  fields: Record<string, string>;
  setField: (k: string, v: string) => void;
}) {
  return (
    <View style={styles.row}>
      <TextInput
        style={[styles.input, styles.half]}
        placeholder={left.placeholder}
        value={fields[left.key]}
        onChangeText={(v) => setField(left.key, v)}
      />
      <TextInput
        style={[styles.input, styles.half]}
        placeholder={right.placeholder}
        value={fields[right.key]}
        onChangeText={(v) => setField(right.key, v)}
      />
    </View>
  );
}

function ImagePreviewRow({
  images,
  onRemove,
}: {
  images: PickedImage[];
  onRemove?: (index: number) => void;
}) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.previewRow}
    >
      {images.map((img, idx) => {
        const isPdf =
          img.type === 'application/pdf' ||
          img.name.toLowerCase().endsWith('.pdf');
        return (
          <View key={`${img.uri}-${idx}`} style={styles.previewBox}>
            {isPdf ? (
              <View style={styles.pdfPreview}>
                <Ionicons
                  name="document-text-outline"
                  size={24}
                  color={BrandColors.navy}
                />
                <Text style={styles.pdfPreviewName} numberOfLines={1}>
                  {img.name}
                </Text>
              </View>
            ) : (
              <Image source={{ uri: img.uri }} style={styles.previewImage} />
            )}
            {onRemove && (
              <Pressable
                style={styles.removeBadge}
                onPress={() => onRemove(idx)}
                hitSlop={6}
              >
                <Ionicons name="close-circle" size={20} color={BrandColors.danger} />
              </Pressable>
            )}
          </View>
        );
      })}
    </ScrollView>
  );
}

function ReviewSection({
  title,
  rows,
  onEdit,
  children,
}: {
  title: string;
  rows: [string, string | undefined][];
  onEdit: () => void;
  children?: React.ReactNode;
}) {
  const filled = rows.filter(([, v]) => v !== undefined && v !== null && String(v).trim() !== '');

  return (
    <View style={styles.sectionCard}>
      <View style={styles.reviewSectionTop}>
        <Text style={styles.sectionHeader}>{title}</Text>
        {onEdit ? (
          <Pressable onPress={onEdit} hitSlop={8}>
            <Text style={styles.editLink}>Edit</Text>
          </Pressable>
        ) : null}
      </View>
      {filled.length === 0 ? (
        <Text style={styles.emptyReview}>No fields filled in this section.</Text>
      ) : (
        filled.map(([label, value]) => (
          <View key={label} style={styles.reviewRow}>
            <Text style={styles.reviewKey}>{label}</Text>
            <Text style={styles.reviewVal}>{value}</Text>
          </View>
        ))
      )}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: BrandColors.pageBg },
  stepHeader: {
    backgroundColor: BrandColors.cardBg,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: BrandColors.border,
    gap: 8,
  },
  stepTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  stepCounter: { fontSize: 13, fontWeight: '700', color: BrandColors.navy, flex: 1 },
  draftActions: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  draftBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: BrandColors.iceBg,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  draftBtnText: { fontSize: 11, fontWeight: '700', color: BrandColors.navy },
  clearDraftText: { fontSize: 11, fontWeight: '700', color: BrandColors.crimson },
  progressTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: BrandColors.inputBg,
    overflow: 'hidden',
  },
  progressFill: { height: 6, backgroundColor: BrandColors.crimson },
  draftBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: BrandColors.iceBg,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
  },
  draftBannerText: { fontSize: 11, fontWeight: '700', color: BrandColors.navy },
  container: { flex: 1 },
  content: { padding: 14, paddingBottom: 80 },
  sectionCard: {
    backgroundColor: BrandColors.cardBg,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: BrandColors.border,
    gap: 10,
  },
  sectionHeader: {
    fontSize: 15,
    fontWeight: '700',
    color: BrandColors.navy,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    paddingBottom: 6,
  },
  fieldGroup: { gap: 6 },
  label: { fontSize: 12, fontWeight: '700', color: BrandColors.navy },
  req: { color: BrandColors.danger },
  input: {
    backgroundColor: BrandColors.inputBg,
    borderWidth: 1,
    borderColor: BrandColors.inputBorder,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    color: BrandColors.textPrimary,
  },
  row: { flexDirection: 'row', gap: 10 },
  half: { flex: 1 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: BrandColors.border,
    backgroundColor: BrandColors.pageBg,
  },
  chipActive: { backgroundColor: BrandColors.navy, borderColor: BrandColors.navy },
  chipText: { fontSize: 12, color: BrandColors.textPrimary, fontWeight: '600' },
  chipTextActive: { color: '#ffffff' },
  uploadBtn: {
    backgroundColor: BrandColors.inputBg,
    borderWidth: 1,
    borderColor: BrandColors.navy,
    borderStyle: 'dashed',
    borderRadius: 8,
    paddingVertical: 11,
    alignItems: 'center',
  },
  uploadBtnText: { color: BrandColors.navy, fontWeight: '600', fontSize: 13 },
  uploadGroup: { gap: 8 },
  previewRow: { flexDirection: 'row', gap: 10, paddingVertical: 4 },
  previewBox: { position: 'relative' },
  previewImage: {
    width: 78,
    height: 78,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: BrandColors.border,
    backgroundColor: BrandColors.inputBg,
  },
  pdfPreview: {
    width: 78,
    height: 78,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: BrandColors.border,
    backgroundColor: BrandColors.iceBg,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 6,
    gap: 4,
  },
  pdfPreviewName: { fontSize: 10, fontWeight: '600', color: BrandColors.navy },
  removeBadge: {
    position: 'absolute',
    top: -6,
    right: -6,
    backgroundColor: '#ffffff',
    borderRadius: 10,
  },
  calcBox: {
    backgroundColor: BrandColors.iceBg,
    borderRadius: 8,
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  calcText: { fontSize: 12, fontWeight: '700', color: BrandColors.navy },
  reviewSectionTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  editLink: { fontSize: 12, fontWeight: '700', color: BrandColors.crimson },
  emptyReview: { fontSize: 12, color: BrandColors.textMuted },
  reviewRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    paddingVertical: 6,
    gap: 10,
  },
  reviewKey: { fontSize: 12, color: BrandColors.textMuted, flex: 1 },
  reviewVal: {
    fontSize: 12,
    fontWeight: '600',
    color: BrandColors.textPrimary,
    flex: 1,
    textAlign: 'right',
  },
  footer: {
    flexDirection: 'row',
    gap: 10,
    padding: 12,
    backgroundColor: BrandColors.cardBg,
    borderTopWidth: 1,
    borderTopColor: BrandColors.border,
  },
  prevBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: BrandColors.navy,
    borderRadius: 10,
    paddingVertical: 12,
  },
  prevText: { color: BrandColors.navy, fontWeight: '700', fontSize: 14 },
  nextBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: BrandColors.navy,
    borderRadius: 10,
    paddingVertical: 12,
  },
  submitBtn: {
    flex: 1,
    backgroundColor: BrandColors.crimson,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nextText: { color: '#ffffff', fontWeight: '700', fontSize: 14 },
});
