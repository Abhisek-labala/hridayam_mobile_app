import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { Alert } from 'react-native';

export interface PickedUploadFile {
  uri: string;
  name: string;
  type: string;
}

const ALLOWED_EXTENSIONS = new Set(['jpg', 'jpeg', 'png', 'pdf']);

function isAllowedFile(name: string, mimeType?: string | null): boolean {
  const ext = name.split('.').pop()?.toLowerCase() || '';
  if (ALLOWED_EXTENSIONS.has(ext)) return true;
  if (!mimeType) return false;
  return (
    mimeType === 'application/pdf' ||
    mimeType === 'image/jpeg' ||
    mimeType === 'image/png'
  );
}

async function launchCamera(): Promise<PickedUploadFile[]> {
  const perm = await ImagePicker.requestCameraPermissionsAsync();
  if (!perm.granted) {
    Alert.alert('Permission Required', 'Allow camera access to take a photo.');
    return [];
  }

  const result = await ImagePicker.launchCameraAsync({
    mediaTypes: ['images'],
    quality: 0.85,
  });

  if (result.canceled || !result.assets.length) return [];

  return result.assets.map((asset, i) => {
    const ext = asset.uri.split('.').pop()?.toLowerCase() || 'jpg';
    return {
      uri: asset.uri,
      name: asset.fileName || `photo_${Date.now()}_${i}.${ext}`,
      type: asset.mimeType || `image/${ext === 'jpg' ? 'jpeg' : ext}`,
    };
  });
}

async function launchGallery(multiple: boolean): Promise<PickedUploadFile[]> {
  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) {
    Alert.alert('Permission Required', 'Allow gallery access to select images.');
    return [];
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    quality: 0.85,
    allowsMultipleSelection: multiple,
  });

  if (result.canceled || !result.assets.length) return [];

  return result.assets
    .map((asset, i) => {
      const ext = asset.uri.split('.').pop()?.toLowerCase() || 'jpg';
      const name = asset.fileName || `image_${Date.now()}_${i}.${ext}`;
      const type = asset.mimeType || `image/${ext === 'jpg' ? 'jpeg' : ext}`;
      return { uri: asset.uri, name, type };
    })
    .filter((f) => isAllowedFile(f.name, f.type));
}

async function launchDriveOrFiles(multiple: boolean): Promise<PickedUploadFile[]> {
  const result = await DocumentPicker.getDocumentAsync({
    type: ['image/jpeg', 'image/png', 'application/pdf'],
    multiple,
    copyToCacheDirectory: true,
  });

  if (result.canceled || !result.assets.length) return [];

  const valid: PickedUploadFile[] = [];
  for (const asset of result.assets) {
    if (!isAllowedFile(asset.name, asset.mimeType)) {
      Alert.alert(
        'Unsupported File',
        `${asset.name} is not a PDF, PNG, or JPG file.`
      );
      continue;
    }
    valid.push({
      uri: asset.uri,
      name: asset.name,
      type: asset.mimeType || 'application/octet-stream',
    });
  }
  return valid;
}

/**
 * Prompt the user to Take Picture (Camera), Pick from Gallery, or Upload from Drive/Files (PDF/PNG/JPG).
 */
export function promptFileUpload(options: {
  title: string;
  multiple?: boolean;
  onPicked: (files: PickedUploadFile[]) => void;
}): void {
  const multiple = Boolean(options.multiple);

  Alert.alert(options.title, 'Accepted formats: PDF, PNG, JPG', [
    {
      text: 'Take Picture (Camera)',
      onPress: () => {
        void launchCamera().then((files) => {
          if (files.length) options.onPicked(files);
        });
      },
    },
    {
      text: 'Choose from Gallery',
      onPress: () => {
        void launchGallery(multiple).then((files) => {
          if (files.length) options.onPicked(files);
        });
      },
    },
    {
      text: 'Upload from Drive / Files (PDF/JPG/PNG)',
      onPress: () => {
        void launchDriveOrFiles(multiple).then((files) => {
          if (files.length) options.onPicked(files);
        });
      },
    },
    { text: 'Cancel', style: 'cancel' },
  ]);
}
