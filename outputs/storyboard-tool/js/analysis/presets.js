export const PRESETS = [
  {
    id: "ui",
    label: "UI demo",
    sensitivity: 10,
    sampleRate: 12,
    regularInterval: 0.5,
    maxFrames: 120,
  },
  {
    id: "motion",
    label: "Motion",
    sensitivity: 14,
    sampleRate: 8,
    regularInterval: 1,
    maxFrames: 120,
  },
  {
    id: "long",
    label: "Long video",
    sensitivity: 22,
    sampleRate: 4,
    regularInterval: 2,
    maxFrames: 60,
  },
];

export function getPreset(id) {
  return PRESETS.find((preset) => preset.id === id) || null;
}

export function applyPresetToElements(elements, preset) {
  elements.sensitivityInput.value = String(preset.sensitivity);
  elements.sensitivityValue.value = String(preset.sensitivity);
  elements.sampleRateInput.value = String(preset.sampleRate);
  elements.sampleRateValue.value = String(preset.sampleRate);
  elements.regularInput.value = String(preset.regularInterval);
  elements.maxFramesInput.value = String(preset.maxFrames);
}

export function detectActivePreset(elements) {
  return PRESETS.find(
    (preset) =>
      Number(elements.sensitivityInput.value) === preset.sensitivity &&
      Number(elements.sampleRateInput.value) === preset.sampleRate &&
      Number(elements.regularInput.value) === preset.regularInterval &&
      Number(elements.maxFramesInput.value) === preset.maxFrames,
  )?.id || null;
}
