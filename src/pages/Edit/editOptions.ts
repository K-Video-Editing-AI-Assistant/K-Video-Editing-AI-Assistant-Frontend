export const TEMPLATE_OPTIONS = [
  { value: 'none', label: '없음', color: 'transparent' },
  { value: 'black', label: '블랙', color: '#111111' },
  { value: 'white', label: '화이트', color: '#f8f8f8' },
  { value: 'navy', label: '네이비', color: '#123451' },
] as const;

export type EditOptions = {
  font: string;
  size: number;
  bold: boolean;
  box: boolean;
  template: (typeof TEMPLATE_OPTIONS)[number]['value'];
  title: string;
};
