import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { getRmPrivateFileUrl, rmApi } from '@/src/api/roles';
import { tokenStorage } from '@/src/auth/storage';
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

export default function RmPatientDetailScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const params = useLocalSearchParams<{ id?: string }>();
  const patientId = Number(params.id || 0);
  const [token, setToken] = useState<string | null>(null);
  const [previewUri, setPreviewUri] = useState<string | null>(null);

  useEffect(() => {
    void tokenStorage.getToken().then(setToken);
  }, []);

  const { data: patient, isLoading, refetch } = useQuery({
    queryKey: ['rm', 'patient', patientId],
    queryFn: () => rmApi.getPatientById(patientId),
    enabled: patientId > 0,
  });

  const approveMutation = useMutation({
    mutationFn: rmApi.approvePatient,
    onSuccess: (res) => {
      Alert.alert('Approved', res.message || 'Patient approved.');
      void refetch();
      void queryClient.invalidateQueries({ queryKey: ['rm', 'patients'] });
    },
    onError: () => Alert.alert('Error', 'Failed to approve patient.'),
  });

  const rejectMutation = useMutation({
    mutationFn: rmApi.rejectPatient,
    onSuccess: (res) => {
      Alert.alert('Rejected', res.message || 'Patient rejected.');
      void refetch();
      void queryClient.invalidateQueries({ queryKey: ['rm', 'patients'] });
    },
    onError: () => Alert.alert('Error', 'Failed to reject patient.'),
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

      {(!patient.approved_status || patient.approved_status === 'Pending') && (
        <View style={styles.actionRow}>
          <Pressable
            style={[
              styles.actionBtn,
              { backgroundColor: BrandColors.success },
              (approveMutation.isPending || rejectMutation.isPending) && { opacity: 0.75 },
            ]}
            onPress={() => approveMutation.mutate(patient.id)}
            disabled={approveMutation.isPending || rejectMutation.isPending}
          >
            {approveMutation.isPending ? (
              <ActivityIndicator size="small" color="#ffffff" />
            ) : (
              <>
                <Ionicons name="checkmark-circle-outline" size={16} color="#ffffff" />
                <Text style={styles.actionText}>Approve</Text>
              </>
            )}
          </Pressable>
          <Pressable
            style={[
              styles.actionBtn,
              { backgroundColor: BrandColors.maroon },
              (approveMutation.isPending || rejectMutation.isPending) && { opacity: 0.75 },
            ]}
            onPress={() => rejectMutation.mutate(patient.id)}
            disabled={approveMutation.isPending || rejectMutation.isPending}
          >
            {rejectMutation.isPending ? (
              <ActivityIndicator size="small" color="#ffffff" />
            ) : (
              <>
                <Ionicons name="close-circle-outline" size={16} color="#ffffff" />
                <Text style={styles.actionText}>Reject</Text>
              </>
            )}
          </Pressable>
        </View>
      )}

      {docImages.length > 0 && (
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Uploaded Documents</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={styles.docRow}>
              {docImages.map((doc) => {
                const url = getRmPrivateFileUrl(doc.path);
                if (!url) return null;
                const isPdf = doc.path.toLowerCase().endsWith('.pdf');
                return (
                  <Pressable
                    key={`${doc.label}-${doc.path}`}
                    style={styles.docCard}
                    onPress={() => !isPdf && setPreviewUri(url)}
                  >
                    {isPdf ? (
                      <View style={styles.pdfThumb}>
                        <Ionicons
                          name="document-text-outline"
                          size={28}
                          color={BrandColors.crimson}
                        />
                        <Text style={styles.pdfLabel}>PDF</Text>
                      </View>
                    ) : (
                      <Image
                        source={{ uri: url, headers: authHeaders }}
                        style={styles.docThumb}
                        resizeMode="cover"
                      />
                    )}
                    <Text style={styles.docLabel} numberOfLines={1}>
                      {doc.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </ScrollView>
        </View>
      )}

      <DetailSection
        title="Basic Information"
        entries={[
          ['Doctor', patient.doctor_name],
          ['Camp ID', patient.camp_id],
          ['Type', (patient as any).patient_type],
          ['Enrolled', patient.patient_enrolled],
          ['City', (patient as any).city],
          ['State', (patient as any).state],
          ['Cipla Brand', patient.cipla_brand_prescribed],
          ['Medicine', patient.medicine],
          ['Competitor', patient.compititor],
        ]}
      />

      {patient.cardio_detail ? (
        <DetailSection
          title="Cardio Details"
          entries={Object.entries(patient.cardio_detail)}
        />
      ) : null}

      {patient.medication_detail ? (
        <DetailSection
          title="Medication & Lifestyle"
          entries={Object.entries(patient.medication_detail)}
        />
      ) : null}

      <Modal
        visible={Boolean(previewUri)}
        transparent
        animationType="fade"
        onRequestClose={() => setPreviewUri(null)}
      >
        <View style={styles.modalOverlay}>
          <Pressable
            style={styles.modalClose}
            onPress={() => setPreviewUri(null)}
          >
            <Ionicons name="close-circle" size={34} color="#ffffff" />
          </Pressable>
          {previewUri && (
            <Image
              source={{ uri: previewUri, headers: authHeaders }}
              style={styles.modalImage}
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
    backgroundColor: BrandColors.navy,
    borderRadius: 14,
    padding: 16,
    gap: 4,
  },
  name: { fontSize: 18, fontWeight: '800', color: '#ffffff' },
  meta: { fontSize: 12, color: '#e2e8f0' },
  actionRow: { flexDirection: 'row', gap: 10 },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    gap: 6,
    borderRadius: 10,
    paddingVertical: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionText: { color: '#ffffff', fontWeight: '700', fontSize: 13 },
  card: {
    backgroundColor: BrandColors.cardBg,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: BrandColors.border,
    gap: 8,
  },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: BrandColors.navy },
  empty: { fontSize: 12, color: BrandColors.textMuted },
  kvRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: BrandColors.pageBg,
    paddingBottom: 6,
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
    flex: 1.3,
    textAlign: 'right',
  },
  docRow: { flexDirection: 'row', gap: 10 },
  docCard: { width: 104, alignItems: 'center', gap: 4 },
  docThumb: {
    width: 104,
    height: 104,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: BrandColors.border,
    backgroundColor: BrandColors.pageBg,
  },
  pdfThumb: {
    width: 104,
    height: 104,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: BrandColors.border,
    backgroundColor: BrandColors.iceBg,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  pdfLabel: { fontSize: 11, fontWeight: '700', color: BrandColors.crimson },
  docLabel: { fontSize: 11, fontWeight: '600', color: BrandColors.navy },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.9)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  modalClose: { position: 'absolute', top: 44, right: 20, zIndex: 10 },
  modalImage: { width: '100%', height: '80%' },
});
