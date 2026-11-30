export function shouldOpenShelves({
  enabled,
  scrollTop,
  scrollHeight,
  clientHeight,
  verticalIntent,
}: {
  enabled: boolean;
  scrollTop: number;
  scrollHeight: number;
  clientHeight: number;
  verticalIntent: number;
}): boolean {
  return enabled && verticalIntent > 0 && scrollTop + clientHeight >= scrollHeight - 2;
}
