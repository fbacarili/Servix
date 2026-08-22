export function getDeviceLabel(params: {
  brand?: string | null;
  model?: string | null;
  categoryName?: string | null;
  equipmentTypeManual?: string | null;
}): string {
  return (
    [params.brand, params.model].filter(Boolean).join(" ") ||
    params.categoryName ||
    params.equipmentTypeManual ||
    "Equipo"
  );
}
