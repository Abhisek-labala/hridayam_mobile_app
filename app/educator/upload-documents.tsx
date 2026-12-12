import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { educatorApi } from '@/src/api/roles';
import { BrandColors } from '@/src/theme/colors';
import {
  promptFileUpload,
  type PickedUploadFile,
} from '@/src/utils/filePicker';

function FilePreviewStrip({
  files,
  onRemove,
}: {
  files: PickedUploadFile[];
  onRemove: (idx: number) => void;
}) {
  if (files.length === 0) return null;
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.previewRow}
    >
      {files.map((f, idx) => {
        const isPdf =
          f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf');
        return (
          <View key={`${f.uri}-${idx}`} style={styles.previewBox}>
            {isPdf ? (
              <View style={styles.pdfPreview}>
                <Ionicons
                  name="document-text-outline"
                  size={24}
                  color={BrandColors.navy}
                />
                <Text style={styles.pdfName} numberOfLines={1}>
                  {f.name}
                </Text>
              </View>
            ) : (
              <Image source={{ uri: f.uri }} style={styles.previewImg} />
            )}
            <Pressable
              style={styles.removeBadge}
              onPress={() => onRemove(idx)}
              hitSlop={6}
            >
              <Ionicons name="close-circle" size={20} color={BrandColors.danger} />
            </Pressable>
          </View>
        );
      })}
    </ScrollView>
  );
}

export default function UploadDocumentsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    patient_id?: string;
    patient_name?: string;
  }>();

  const [patientId, setPatientId] = useState(params.patient_id ?? '');
  const [patientName, setPatientName] = useState(params.patient_name ?? '');
  const [consentFile, setConsentFile] = useState<PickedUploadFile | null>(null);
  const [purchaseBill, setPurchaseBill] = useState<PickedUploadFile | null>(null);
  const [prescriptions, setPrescriptions] = useState<PickedUploadFile[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const pickDocument = (target: 'consent' | 'bill' | 'prescription') => {
    const title =
      target === 'consent'
        ? 'Upload Consent Form'
        : target === 'bill'
          ? 'Upload Purchase Bill'
          : 'Upload Prescription';

    promptFileUpload({
      title,
      multiple: target === 'prescription',
      onPicked: (files) => {
        if (target === 'consent') setConsentFile(files[0]);
        else if (target === 'bill') setPurchaseBill(files[0]);
        else setPrescriptions((prev) => [...prev, ...files]);
      },
    });
  };

  const handleUpload = async () => {
    if (!patientId.trim() || !patientName.trim()) {
      Alert.alert('Validation', 'Patient ID and Patient Name are required.');
      return;
    }

    if (!consentFile && !purchaseBill && prescriptions.length === 0) {
      Alert.alert('Validation', 'Attach at least one document to upload.');
      return;
    }

    const formData = new FormData();
    formData.append('patient_id', patientId.trim());
    formData.append('patient_name', patientName.trim());
    if (consentFile) formData.append('consent_form', consentFile as any);
    if (purchaseBill) formData.append('purchase_bill', purchaseBill as any);
    prescriptions.forEach((p) => {
      formData.append('prescription_file[]', p as any);
    });

    setSubmitting(true);
    try {
      const res = await educatorApi.uploadDocuments(formData);
      Alert.alert('Uploaded', res?.message || 'Documents uploaded successfully.');
      router.back();
    } catch (err: any) {
      Alert.alert(
        'Upload Failed',
        err?.response?.data?.message || 'Unable to upload documents.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Upload Patient Documents</Text>
      <TextInput
        style={styles.input}
        placeholder="Patient ID *"
        keyboardType="numeric"
        value={patientId}
        onChangeText={setPatientId}
      />
      <TextInput
        style={styles.input}
        placeholder="Patient Name *"
        value={patientName}
        onChangeText={setPatientName}
      />

      <View style={styles.pickerGroup}>
        <Pressable style={styles.pickBtn} onPress={() => pickDocument('consent')}>
          <Text style={styles.pickText}>
            {consentFile
              ? `Consent: ${consentFile.name}`
              : '+ Upload Consent Form (Camera / Gallery / PDF)'}
          </Text>
        </Pressable>
        <FilePreviewStrip
          files={consentFile ? [consentFile] : []}
          onRemove={() => setConsentFile(null)}
        />

        <Pressable style={styles.pickBtn} onPress={() => pickDocument('bill')}>
          <Text style={styles.pickText}>
            {purchaseBill
              ? `Bill: ${purchaseBill.name}`
              : '+ Upload Purchase Bill (Camera / Gallery / PDF)'}
          </Text>
        </Pressable>
        <FilePreviewStrip
          files={purchaseBill ? [purchaseBill] : []}
          onRemove={() => setPurchaseBill(null)}
        />

        <Pressable
          style={styles.pickBtn}
          onPress={() => pickDocument('prescription')}
        >
          <Text style={styles.pickText}>
            + Upload Prescription ({prescriptions.length} selected)
          </Text>
        </Pressable>
        <FilePreviewStrip
          files={prescriptions}
          onRemove={(idx) =>
            setPrescriptions((prev) => prev.filter((_, i) => i !== idx))
          }
        />
      </View>

      <Pressable
        style={styles.submitBtn}
        onPress={() => void handleUpload()}
        disabled={submitting}
      >
        {submitting ? (
          <ActivityIndicator color="#ffffff" />
        ) : (
          <Text style={styles.submitText}>Upload Documents</Text>
        )}
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BrandColors.pageBg },
  content: { padding: 16, gap: 12, paddingBottom: 32 },
  title: { fontSize: 18, fontWeight: '700', color: BrandColors.navy },
  input: {
    backgroundColor: BrandColors.cardBg,
    borderWidth: 1,
    borderColor: BrandColors.border,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  pickerGroup: { gap: 10, marginTop: 4 },
  pickBtn: {
    backgroundColor: BrandColors.inputBg,
    borderWidth: 1,
    borderColor: BrandColors.navy,
    borderStyle: 'dashed',
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 12,
    alignItems: 'center',
  },
  pickText: { color: BrandColors.navy, fontWeight: '600', fontSize: 13 },
  previewRow: { flexDirection: 'row', gap: 10, paddingVertical: 4 },
  previewBox: { position: 'relative' },
  previewImg: {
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
  pdfName: { fontSize: 10, fontWeight: '600', color: BrandColors.navy },
  removeBadge: {
    position: 'absolute',
    top: -6,
    right: -6,
    backgroundColor: '#ffffff',
    borderRadius: 10,
  },
  submitBtn: {
    backgroundColor: BrandColors.crimson,
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 8,
  },
  submitText: { color: '#ffffff', fontWeight: '700', fontSize: 15 },
});
