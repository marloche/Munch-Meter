// Barcode scanner. zxing loads only when the scanner opens, so the app itself stays small.
import { useEffect, useRef, useState } from 'react';
import { isBarcode } from '../logic/off';

export function Scanner({ onCode }: { onCode: (code: string) => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState('');
  const [manual, setManual] = useState('');

  useEffect(() => {
    let done = false;
    let controls: { stop: () => void } | undefined;
    (async () => {
      try {
        const [{ BrowserMultiFormatReader }, { BarcodeFormat, DecodeHintType }] = await Promise.all([
          import('@zxing/browser'),
          import('@zxing/library'),
        ]);
        const hints = new Map();
        hints.set(DecodeHintType.POSSIBLE_FORMATS, [BarcodeFormat.EAN_13, BarcodeFormat.EAN_8, BarcodeFormat.UPC_A, BarcodeFormat.UPC_E]);
        const reader = new BrowserMultiFormatReader(hints);
        if (done || !video.current) return;
        controls = await reader.decodeFromConstraints({ video: { facingMode: 'environment' } }, video.current, (result) => {
          if (result && !done) {
            done = true;
            controls?.stop();
            navigator.vibrate?.(40);
            onCode(result.getText());
          }
        });
        if (done) controls.stop();
      } catch (e) {
        const name = (e as Error)?.name;
        setError(
          name === 'NotAllowedError'
            ? 'Camera blocked. Allow camera access for this site in Settings, or type the number below.'
            : 'Camera not available here. Type the barcode number below.',
        );
      }
    })();
    return () => {
      done = true;
      controls?.stop();
    };
  }, [onCode]);

  return (
    <div className="scanner">
      {!error && (
        <div className="scan-view">
          <video ref={video} playsInline muted autoPlay aria-label="Camera view" />
          <div className="scan-frame" aria-hidden="true" />
        </div>
      )}
      <p className="hint">{error || 'Point the camera at the barcode. It reads by itself.'}</p>
      <form
        className="row"
        onSubmit={(e) => {
          e.preventDefault();
          if (isBarcode(manual)) onCode(manual.trim());
        }}
      >
        <input inputMode="numeric" placeholder="Barcode number" aria-label="Barcode number" value={manual} onChange={(e) => setManual(e.target.value.replace(/\D/g, ''))} />
        <button className="btn" disabled={!isBarcode(manual)}>
          Look up
        </button>
      </form>
    </div>
  );
}
