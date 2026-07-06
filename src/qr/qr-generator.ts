import type { Station } from "../game/types";

const version = 2;
const errorCorrectionCodewords = 10;
const dataCodewords = 34;
const size = version * 4 + 17;
const quietZone = 4;

export interface PrintableQr {
  stationId: string;
  stationName: string;
  manualCode: string;
  qrImage?: string;
  svg: string;
}

export function createQrPrintItems(stations: Station[]): PrintableQr[] {
  return stations.map((station) => ({
    stationId: station.id,
    stationName: station.name,
    manualCode: station.qrCode,
    qrImage: station.qrImage,
    svg: generateQrSvg(buildStationQrPayload(station)),
  }));
}

export function buildStationQrPayload(station: Station): string {
  return station.qrCode;
}

export function generateQrSvg(value: string): string {
  const matrix = generateQrMatrix(value);
  const svgSize = size + quietZone * 2;
  const modules = matrix
    .flatMap((row, rowIndex) =>
      row.map((isDark, columnIndex) =>
        isDark
          ? `M${columnIndex + quietZone} ${rowIndex + quietZone}h1v1h-1z`
          : "",
      ),
    )
    .filter(Boolean)
    .join("");

  return `
    <svg class="qr-code-svg" viewBox="0 0 ${svgSize} ${svgSize}" role="img" aria-label="QR ${escapeSvgAttribute(value)}" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges">
      <rect width="${svgSize}" height="${svgSize}" fill="#ffffff"/>
      <path d="${modules}" fill="#000000"/>
    </svg>
  `;
}

function generateQrMatrix(value: string): boolean[][] {
  const data = createDataCodewords(value);
  const errorCorrection = createErrorCorrection(data, errorCorrectionCodewords);
  const codewords = [...data, ...errorCorrection];
  const bits = codewords.flatMap((codeword) => byteToBits(codeword));
  const modules = createEmptyMatrix(false);
  const functionModules = createEmptyMatrix(false);

  drawFunctionPatterns(modules, functionModules);
  drawDataModules(modules, functionModules, bits);
  drawFormatBits(modules, functionModules);

  return modules;
}

function createDataCodewords(value: string): number[] {
  const bytes = Array.from(new TextEncoder().encode(value));

  if (bytes.length > 32) {
    throw new Error(
      `El QR del MVP soporta hasta 32 bytes. Codigo recibido: ${value}`,
    );
  }

  const bits = [
    ...numberToBits(0b0100, 4),
    ...numberToBits(bytes.length, 8),
    ...bytes.flatMap((byte) => byteToBits(byte)),
  ];
  const remainingBits = dataCodewords * 8 - bits.length;
  bits.push(...Array(Math.min(4, remainingBits)).fill(false));

  while (bits.length % 8 !== 0) {
    bits.push(false);
  }

  const codewords: number[] = [];

  for (let index = 0; index < bits.length; index += 8) {
    codewords.push(bitsToByte(bits.slice(index, index + 8)));
  }

  const padBytes = [0xec, 0x11];
  let padIndex = 0;

  while (codewords.length < dataCodewords) {
    codewords.push(padBytes[padIndex % padBytes.length]);
    padIndex += 1;
  }

  return codewords;
}

function drawFunctionPatterns(
  modules: boolean[][],
  functionModules: boolean[][],
): void {
  drawFinderPattern(modules, functionModules, 0, 0);
  drawFinderPattern(modules, functionModules, 0, size - 7);
  drawFinderPattern(modules, functionModules, size - 7, 0);
  drawAlignmentPattern(modules, functionModules, 18, 18);
  drawTimingPatterns(modules, functionModules);
  drawFormatBits(modules, functionModules);
  setFunctionModule(modules, functionModules, size - 8, 8, true);
}

function drawFinderPattern(
  modules: boolean[][],
  functionModules: boolean[][],
  top: number,
  left: number,
): void {
  for (let row = -1; row <= 7; row += 1) {
    for (let column = -1; column <= 7; column += 1) {
      const matrixRow = top + row;
      const matrixColumn = left + column;

      if (!isInside(matrixRow, matrixColumn)) {
        continue;
      }

      const isFinder =
        row >= 0 &&
        row <= 6 &&
        column >= 0 &&
        column <= 6 &&
        (row === 0 ||
          row === 6 ||
          column === 0 ||
          column === 6 ||
          (row >= 2 && row <= 4 && column >= 2 && column <= 4));

      setFunctionModule(
        modules,
        functionModules,
        matrixRow,
        matrixColumn,
        isFinder,
      );
    }
  }
}

function drawAlignmentPattern(
  modules: boolean[][],
  functionModules: boolean[][],
  centerRow: number,
  centerColumn: number,
): void {
  for (let row = -2; row <= 2; row += 1) {
    for (let column = -2; column <= 2; column += 1) {
      const distance = Math.max(Math.abs(row), Math.abs(column));
      setFunctionModule(
        modules,
        functionModules,
        centerRow + row,
        centerColumn + column,
        distance === 2 || distance === 0,
      );
    }
  }
}

function drawTimingPatterns(
  modules: boolean[][],
  functionModules: boolean[][],
): void {
  for (let index = 8; index < size - 8; index += 1) {
    const isDark = index % 2 === 0;
    setFunctionModule(modules, functionModules, 6, index, isDark);
    setFunctionModule(modules, functionModules, index, 6, isDark);
  }
}

function drawDataModules(
  modules: boolean[][],
  functionModules: boolean[][],
  bits: boolean[],
): void {
  let bitIndex = 0;
  let upward = true;

  for (let rightColumn = size - 1; rightColumn >= 1; rightColumn -= 2) {
    if (rightColumn === 6) {
      rightColumn -= 1;
    }

    for (let vertical = 0; vertical < size; vertical += 1) {
      const row = upward ? size - 1 - vertical : vertical;

      for (let columnOffset = 0; columnOffset < 2; columnOffset += 1) {
        const column = rightColumn - columnOffset;

        if (functionModules[row][column]) {
          continue;
        }

        let bit = bits[bitIndex] ?? false;

        if (shouldApplyMask(row, column)) {
          bit = !bit;
        }

        modules[row][column] = bit;
        bitIndex += 1;
      }
    }

    upward = !upward;
  }
}

function drawFormatBits(
  modules: boolean[][],
  functionModules: boolean[][],
): void {
  const formatBits = getFormatBits();

  for (let index = 0; index < 15; index += 1) {
    const bit = ((formatBits >>> index) & 1) !== 0;

    if (index < 6) {
      setFunctionModule(modules, functionModules, 8, index, bit);
    } else if (index < 8) {
      setFunctionModule(modules, functionModules, 8, index + 1, bit);
    } else {
      setFunctionModule(modules, functionModules, 14 - index, 8, bit);
    }

    if (index < 8) {
      setFunctionModule(modules, functionModules, 8, size - 1 - index, bit);
    } else {
      setFunctionModule(modules, functionModules, size - 15 + index, 8, bit);
    }
  }

  setFunctionModule(modules, functionModules, size - 8, 8, true);
}

function getFormatBits(): number {
  const errorCorrectionLevelLow = 0b01;
  const maskPattern = 0b000;
  const formatData = (errorCorrectionLevelLow << 3) | maskPattern;
  let remainder = formatData << 10;

  for (let bit = 14; bit >= 10; bit -= 1) {
    if (((remainder >>> bit) & 1) !== 0) {
      remainder ^= 0x537 << (bit - 10);
    }
  }

  return ((formatData << 10) | remainder) ^ 0x5412;
}

function shouldApplyMask(row: number, column: number): boolean {
  return (row + column) % 2 === 0;
}

function setFunctionModule(
  modules: boolean[][],
  functionModules: boolean[][],
  row: number,
  column: number,
  isDark: boolean,
): void {
  modules[row][column] = isDark;
  functionModules[row][column] = true;
}

function createErrorCorrection(data: number[], degree: number): number[] {
  const divisor = createGeneratorPolynomial(degree);
  const result = Array(degree).fill(0) as number[];

  for (const dataByte of data) {
    const factor = dataByte ^ result.shift()!;
    result.push(0);

    for (let index = 0; index < divisor.length; index += 1) {
      result[index] ^= gfMultiply(divisor[index], factor);
    }
  }

  return result;
}

function createGeneratorPolynomial(degree: number): number[] {
  const result = Array(degree).fill(0) as number[];
  result[degree - 1] = 1;
  let root = 1;

  for (let index = 0; index < degree; index += 1) {
    for (let coefficient = 0; coefficient < result.length; coefficient += 1) {
      result[coefficient] = gfMultiply(result[coefficient], root);

      if (coefficient + 1 < result.length) {
        result[coefficient] ^= result[coefficient + 1];
      }
    }

    root = gfMultiply(root, 0x02);
  }

  return result;
}

function gfMultiply(left: number, right: number): number {
  let result = 0;

  for (let bit = 7; bit >= 0; bit -= 1) {
    result = (result << 1) ^ ((result >>> 7) * 0x11d);
    result ^= ((right >>> bit) & 1) * left;
  }

  return result & 0xff;
}

function byteToBits(value: number): boolean[] {
  return numberToBits(value, 8);
}

function numberToBits(value: number, width: number): boolean[] {
  return Array.from({ length: width }, (_, index) => {
    const shift = width - index - 1;
    return ((value >>> shift) & 1) !== 0;
  });
}

function bitsToByte(bits: boolean[]): number {
  return bits.reduce((value, bit) => (value << 1) | (bit ? 1 : 0), 0);
}

function createEmptyMatrix(initialValue: boolean): boolean[][] {
  return Array.from({ length: size }, () => Array(size).fill(initialValue));
}

function isInside(row: number, column: number): boolean {
  return row >= 0 && row < size && column >= 0 && column < size;
}

function escapeSvgAttribute(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}
