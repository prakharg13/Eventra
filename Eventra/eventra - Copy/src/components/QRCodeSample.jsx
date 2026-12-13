import React, { useMemo } from 'react';

const QRCodeSample = React.memo(function QRCodeSample({ code = 'EVT-PASS-12345', size = 120 }) {
  const matrix = useMemo(() => {
    const safeCode = String(code || 'EVT-PASS-12345');
    const hash = safeCode.split('').reduce((acc, char) => (acc * 31 + char.charCodeAt(0)) | 0, 7);

    return Array.from({ length: 15 }, (_, r) =>
      Array.from({ length: 15 }, (_, c) => {
        // Top-left locator (0..4, 0..4)
        if (r <= 4 && c <= 4) {
          if (r === 0 || r === 4 || c === 0 || c === 4) return true;
          if (r === 2 && c === 2) return true;
          return false;
        }
        // Top-right locator (0..4, 10..14)
        if (r <= 4 && c >= 10) {
          if (r === 0 || r === 4 || c === 10 || c === 14) return true;
          if (r === 2 && c === 12) return true;
          return false;
        }
        // Bottom-left locator (10..14, 0..4)
        if (r >= 10 && c <= 4) {
          if (r === 10 || r === 14 || c === 0 || c === 4) return true;
          if (r === 12 && c === 2) return true;
          return false;
        }
        // Alignment pattern at (10, 10)
        if (r >= 9 && r <= 11 && c >= 9 && c <= 11) {
          if (r === 10 && c === 10) return true;
          return r === 9 || r === 11 || c === 9 || c === 11;
        }
        // Timing bars
        if (r === 5 || c === 5) return (r + c) % 2 === 0;

        const bit = Math.abs((hash ^ (r * 13 + c * 37)) % 100) > 42;
        return bit;
      })
    );
  }, [code]);

  return (
    <div className="bg-white p-2.5 rounded-xl border border-slate-200/90 shadow-xs inline-block">
      <svg
        width={size}
        height={size}
        viewBox="0 0 15 15"
        className="w-full h-full shape-rendering-crisp"
        xmlns="http://www.w3.org/2000/svg"
      >
        <rect width="15" height="15" fill="#ffffff" />
        {matrix.map((row, r) =>
          row.map((active, c) =>
            active ? (
              <rect
                key={`${r}-${c}`}
                x={c}
                y={r}
                width="0.9"
                height="0.9"
                rx="0.15"
                fill="#1e1b4b"
              />
            ) : null
          )
        )}
      </svg>
    </div>
  );
});

export default QRCodeSample;
