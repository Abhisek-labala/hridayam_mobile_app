import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { educatorApi, getEducatorPrivateFileUrl } from '@/src/api/roles';
import { tokenStorage } from '@/src/auth/storage';
import { isFollowupEligible } from '@/src/constants/followupQuestions';
import { BrandColors } from '@/src/theme/colors';

const HIDDEN_KEYS = new Set(['id', 'uuid', 'created_at', 'updated_at', 'date']);

function DetailSection({
  title,
  entries,
}: {
  title: string;
  entries: [string, any][];
}) {
  const visible = entries.filter(
    ([k, v]) => !HIDDEN_KEYS.has(k) && v !== null && v !== '' && v !== undefined
  );

  return (
    <View style={styles.card}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {visible.length === 0 ? (
        <Text style={styles.empty}>No data recorded.</Text>
      ) : (
        visible.map(([key, val]) => (
          <View key={key} style={styles.kvRow}>
            <Text style={styles.kvKey}>{key.replace(/_/g, ' ')}</Text>
            <Text style={styles.kvVal}>{String(val)}</Text>
          </View>
        ))
      )}
    </View>
  );
}

export default function EducatorPatientDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string }>();
  const patientId = Number(params.id || 0);
  const [token, setToken] = useState<string | null>(null);
  const [previewUri, setPreviewUri] = useState<string | null>(null);

  useEffect(() => {
    void tokenStorage.getToken().then(setToken);
  }, []);

  const { data: patient, isLoading } = useQuery({
    queryKey: ['educator', 'patient', patientId],
    queryFn: () => educatorApi.getPatientById(patientId),
    enabled: patientId > 0,
  });

  if (isLoading || !patient) {
    return (
      <View style={styles.center}>
        {isLoading ? (
          <ActivityIndicator size="large" color={BrandColors.navy} />
        ) : (
          <Text style={styles.empty}>Patient not found.</Text>
        )}
      </View>
    );
  }

  const docImages: { label: string; path: string }[] = [
    ...(patient.consent_form_file
      ? [{ label: 'Consent Form', path: patient.consent_form_file }]
      : []),
    ...(patient.purchase_bill
      ? [{ label: 'Purchase Bill', path: patient.purchase_bill }]
      : []),
    ...(patient.prescription_files || []).map((p, idx) => ({
      label: `Prescription ${idx + 1}`,
      path: p,
    })),
  ];

  const authHeaders = token ? { Authorization: `Bearer ${token}` } : undefined;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.heroCard}>
        <Text style={styles.name}>{patient.patient_name || 'Unnamed'}</Text>
        <Text style={styles.meta}>
          {patient.mobile_number || 'N/A'} • {patient.gender || '-'} • Age{' '}
          {patient.age || '-'}
        </Text>
        <Text style={styles.meta}>
          RM Status: {patient.approved_status || 'Pending'} • Date:{' '}
          {patient.date || '-'}
        </Text>
      </View>

      <View style={styles.actionRow}>
        {patient.approved_status === 'Rejected' && (
          <Pressable
            style={styles.actionBtn}
            onPress={() =>
              router.push({
                pathname: '/educator/upload-documents' as any,
                params: {
                  patient_id: String(patient.id),
                  patient_name: patient.patient_name || '',
                },
              })
            }
          >
            <Text style={styles.actionText}>Upload Documents</Text>
          </Pressable>
        )}
        {isFollowupEligible(patient) && (
          <Pressable
            style={[styles.actionBtn, { backgroundColor: BrandColors.maroon }]}
            onPress={() =>
              router.push({
                pathname: '/educator/followups' as any,
                params: {
                  patient_id: String(patient.id),
                  patient_name: patient.patient_name || '',
                },
              })
            }
          >
            <Text style={styles.actionText}>
              Follow-ups ({patient.followup_count ?? 0})
            </Text>
          </Pressable>
        )}
      </View>

      {/* Document Image Previews */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Uploaded Documents</Text>
        {docImages.length === 0 ? (
          <Text style={styles.empty}>No documents uploaded yet.</Text>
        ) : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.previewStrip}
          >
            {docImages.map((doc, idx) => {
              const uri = getEducatorPrivateFileUrl(doc.path);
              const isPdf = doc.path.toLowerCase().endsWith('.pdf');
              return (
                <Pressable
                  key={`${doc.path}-${idx}`}
                  style={styles.previewCard}
                  onPress={() => {
                    if (!isPdf) setPreviewUri(uri);
                  }}
                >
                  {isPdf ? (
                    <View style={styles.pdfBox}>
                      <Ionicons
                        name="document-text-outline"
                        size={28}
                        color={BrandColors.navy}
                      />
                      <Text style={styles.pdfText}>PDF</Text>
                    </View>
                  ) : (
                    <Image
                      source={{ uri, headers: authHeaders }}
                      style={styles.previewThumb}
                      resizeMode="cover"
                    />
                  )}
                  <Text style={styles.previewLabel} numberOfLines={1}>
                    {doc.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        )}
      </View>

      <DetailSection
        title="Doctor, Camp & Enrollment"
        entries={[
          ['Doctor', patient.doctor_name],
          ['Speciality', patient.doctor_speciality],
          ['City', patient.doctor_city],
          ['Camp ID', patient.camp_id],
          ['Cipla Brand Prescribed', patient.cipla_brand_prescribed],
          ['Patient Enrolled', patient.patient_enrolled],
          ['Kit Enrolled', patient.patient_kit_enrolled],
          ['Medicine', patient.medicine],
          ['Competitor', patient.compititor],
          ['Consent Form', patient.has_consent_form ? 'Uploaded' : 'Not Uploaded'],
          ['Prescription', patient.has_prescription ? 'Uploaded' : 'Not Uploaded'],
          ['Purchase Bill', patient.has_purchase_bill ? 'Uploaded' : 'Not Uploaded'],
        ]}
      />

      <DetailSection
        title="Cardio Details"
        entries={Object.entries(patient.cardio_detail || {})}
      />

      <DetailSection
        title="Medication & Lifestyle Details"
        entries={Object.entries(patient.medication_detail || {})}
      />

      {/* Fullscreen Image Preview Modal */}
      <Modal
        visible={Boolean(previewUri)}
        transparent
        animationType="fade"
        onRequestClose={() => setPreviewUri(null)}
      >
        <View style={styles.modalBackdrop}>
          <Pressable
            style={styles.modalClose}
            onPress={() => setPreviewUri(null)}
            hitSlop={12}
          >
            <Ionicons name="close-circle" size={34} color="#ffffff" />
          </Pressable>
          {previewUri && (
            <Image
              source={{ uri: previewUri, headers: authHeaders }}
              style={styles.fullImage}
              resizeMode="contain"
            />
          )}
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BrandColors.pageBg },
  content: { padding: 14, gap: 12, paddingBottom: 32 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  heroCard: {
    backgroundColor: BrandColors.cardBg,
    borderRadius: 12,
    padding: 16,
    borderLeftWidth: 5,
    borderLeftColor: BrandColors.navy,
    borderWidth: 1,
    borderColor: BrandColors.border,
    gap: 4,
  },
  name: { fontSize: 19, fontWeight: '800', color: BrandColors.navy },
  meta: { fontSize: 13, color: BrandColors.textMuted },
  actionRow: { flexDirection: 'row', gap: 10 },
  actionBtn: {
    flex: 1,
    backgroundColor: BrandColors.navy,
    borderRadius: 10,
    paddingVertical: 11,
    alignItems: 'center',
  },
  actionText: { color: '#ffffff', fontWeight: '700', fontSize: 13 },
  card: {
    backgroundColor: BrandColors.cardBg,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: BrandColors.border,
    gap: 6,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: BrandColors.navy,
    marginBottom: 4,
  },
  empty: { fontSize: 13, color: BrandColors.textMuted },
  previewStrip: { flexDirection: 'row', gap: 10, paddingVertical: 4 },
  previewCard: { width: 92, alignItems: 'center', gap: 4 },
  previewThumb: {
    width: 90,
    height: 90,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: BrandColors.border,
    backgroundColor: BrandColors.inputBg,
  },
  pdfBox: {
    width: 90,
    height: 90,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: BrandColors.border,
    backgroundColor: BrandColors.iceBg,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  pdfText: { fontSize: 11, fontWeight: '700', color: BrandColors.navy },
  previewLabel: { fontSize: 11, fontWeight: '600', color: BrandColors.textPrimary },
  kvRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    paddingVertical: 6,
    gap: 10,
  },
  kvKey: {
    fontSize: 12,
    color: BrandColors.textMuted,
    textTransform: 'capitalize',
    flex: 1,
  },
  kvVal: {
    fontSize: 12,
    fontWeight: '600',
    color: BrandColors.textPrimary,
    flex: 1,
    textAlign: 'right',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.9)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  modalClose: {
    position: 'absolute',
    top: 48,
    right: 20,
    zIndex: 10,
  },
  fullImage: {
    width: '100%',
    height: '80%',
  },
});
