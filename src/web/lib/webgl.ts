let supported: boolean | undefined;

export function hasWebGL(): boolean {
  supported ??= Boolean(document.createElement('canvas').getContext('webgl2'));
  return supported;
}
