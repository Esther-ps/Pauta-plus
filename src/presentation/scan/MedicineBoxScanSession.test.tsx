/// <reference lib="dom" />
import { describe, expect, it } from 'vitest';
import { act, createElement } from 'react';
import type { Result } from '../../application/result.js';
import type { CimaMedicineSummaryPage } from '../../application/cima/preview-cima-product-draft.js';
import type { CaptureMedicineBoxImageResult } from '../../application/scan/capture-medicine-box-image.js';
import type { MedicineBoxImageHandle } from '../../application/scan/medicine-box-handle-view.js';
import type { MedicineBoxLabel } from '../../application/scan/medicine-box-label-view.js';
import type { RecognizeMedicineBoxResult } from '../../application/scan/recognize-medicine-box.js';
import { MEDICINE_BOX_RECOGNITION_METRICS_FIXTURE } from '../../domain/scan/medicine-box-recognition-metrics-fixture.js';
import type { MedicineBoxScanObservation } from '../../application/scan/record-medicine-box-scan-telemetry.js';
import {
  SCAN_CAMERA_LABEL,
  SCAN_CLOSE_LABEL,
  SCAN_CONFIRM_PREVIEW_LABEL,
  SCAN_SEARCH_CIMA_LABEL,
} from './scan-content.js';
import { scanMessageForCode } from './scan-messages.js';
import { MedicineBoxScanSession, type MedicineBoxScanSessionProps } from './MedicineBoxScanSession.js';
import { MEDICINE_BOX_OCR_MAX_SESSION_ATTEMPTS } from '../../application/scan/medicine-box-scan-session-telemetry.js';

type Listener = (event: Event) => void;

class TestNode {
  nodeType: number;
  nodeName: string;
  parentNode: TestNode | null = null;
  childNodes: TestNode[] = [];
  ownerDocument: TestNode | null = null;
  nodeValue: string | null = null;
  listeners = new Map<string, Listener[]>();

  constructor(nodeType: number, nodeName: string) {
    this.nodeType = nodeType;
    this.nodeName = nodeName;
  }

  get firstChild(): TestNode | null {
    return this.childNodes[0] ?? null;
  }

  get lastChild(): TestNode | null {
    return this.childNodes[this.childNodes.length - 1] ?? null;
  }

  get nextSibling(): TestNode | null {
    if (!this.parentNode) {
      return null;
    }
    const index = this.parentNode.childNodes.indexOf(this);
    return this.parentNode.childNodes[index + 1] ?? null;
  }

  get previousSibling(): TestNode | null {
    if (!this.parentNode) {
      return null;
    }
    const index = this.parentNode.childNodes.indexOf(this);
    return index > 0 ? (this.parentNode.childNodes[index - 1] ?? null) : null;
  }

  get textContent(): string {
    if (this.nodeType === 3 || this.nodeType === 8) {
      return this.nodeValue ?? '';
    }
    return this.childNodes.map((child) => child.textContent).join('');
  }

  set textContent(value: string) {
    this.childNodes = [];
    if (value !== '') {
      const text = this.ownerDocument?.createTextNode(value);
      if (text) {
        this.appendChild(text);
      }
    }
  }

  get isConnected(): boolean {
    let current: TestNode | null = this;
    while (current) {
      if (current.nodeType === 9) {
        return true;
      }
      current = current.parentNode;
    }
    return false;
  }

  appendChild(child: TestNode): TestNode {
    return this.insertBefore(child, null);
  }

  insertBefore(child: TestNode, ref: TestNode | null): TestNode {
    if (child.parentNode) {
      child.parentNode.removeChild(child);
    }
    child.parentNode = this;
    const index = ref ? this.childNodes.indexOf(ref) : -1;
    if (index >= 0) {
      this.childNodes.splice(index, 0, child);
    } else {
      this.childNodes.push(child);
    }
    return child;
  }

  removeChild(child: TestNode): TestNode {
    const index = this.childNodes.indexOf(child);
    if (index < 0) {
      throw new Error('The node is not a child');
    }
    this.childNodes.splice(index, 1);
    child.parentNode = null;
    return child;
  }

  contains(other: TestNode | null): boolean {
    let current = other;
    while (current) {
      if (current === this) {
        return true;
      }
      current = current.parentNode;
    }
    return false;
  }

  addEventListener(type: string, listener: Listener, options?: boolean | { capture?: boolean }): void {
    const capture = options === true || (typeof options === 'object' && options.capture === true);
    const key = capture ? `capture:${type}` : type;
    const list = this.listeners.get(key) ?? [];
    list.push(listener);
    this.listeners.set(key, list);
  }

  removeEventListener(type: string, listener: Listener, options?: boolean | { capture?: boolean }): void {
    const capture = options === true || (typeof options === 'object' && options.capture === true);
    const key = capture ? `capture:${type}` : type;
    const list = this.listeners.get(key) ?? [];
    this.listeners.set(
      key,
      list.filter((item) => item !== listener),
    );
  }

  dispatchEvent(event: Event): boolean {
    const path: TestNode[] = [];
    let current: TestNode | null = this;
    while (current) {
      path.push(current);
      current = current.parentNode;
    }
    Object.defineProperty(event, 'target', { value: this, configurable: true });
    let stopped = false;
    const stop = () => {
      stopped = true;
    };
    event.stopPropagation = stop;
    event.stopImmediatePropagation = stop;
    event.preventDefault = () => {
      Object.defineProperty(event, 'defaultPrevented', { value: true, configurable: true });
    };
    for (let index = path.length - 1; index >= 0 && !stopped; index -= 1) {
      deliver(path[index], `capture:${event.type}`, event);
    }
    if (event.bubbles !== false) {
      for (let index = 0; index < path.length && !stopped; index += 1) {
        deliver(path[index], event.type, event);
      }
    }
    return true;
  }

  createTextNode(value: string): TestNode {
    const text = new TestNode(3, '#text');
    text.nodeValue = value;
    text.ownerDocument = this.ownerDocument ?? this;
    return text;
  }

  createElement(tag: string): TestElement {
    const element = new TestElement(tag);
    element.ownerDocument = this.nodeType === 9 ? this : this.ownerDocument;
    return element;
  }

  createElementNS(_namespace: string, tag: string): TestElement {
    return this.createElement(tag);
  }

  createComment(value: string): TestNode {
    const comment = new TestNode(8, '#comment');
    comment.nodeValue = value;
    comment.ownerDocument = this.ownerDocument ?? this;
    return comment;
  }
}

class TestElement extends TestNode {
  tagName: string;
  attributes = new Map<string, string>();
  style: CSSStyleDeclaration;
  className = '';
  disabled = false;

  constructor(tag: string) {
    super(1, tag.toUpperCase());
    this.tagName = tag.toUpperCase();
    this.style = new Proxy({} as CSSStyleDeclaration, {
      get: (_target, property) => (property === 'setProperty' || property === 'getPropertyValue' ? () => '' : ''),
      set: () => true,
    });
  }

  setAttribute(name: string, value: string): void {
    this.attributes.set(name, String(value));
  }

  getAttribute(name: string): string | null {
    return this.attributes.get(name) ?? null;
  }

  removeAttribute(name: string): void {
    this.attributes.delete(name);
  }

  hasAttribute(name: string): boolean {
    return this.attributes.has(name);
  }

  setAttributeNS(_namespace: string, name: string, value: string): void {
    this.setAttribute(name, value);
  }

  focus(): void {
    return undefined;
  }

  blur(): void {
    return undefined;
  }
}

class TestDocument extends TestNode {
  documentElement: TestElement;
  body: TestElement;
  defaultView: object | null = null;
  activeElement: TestElement | null = null;

  constructor() {
    super(9, '#document');
    this.ownerDocument = this;
    this.documentElement = new TestElement('html');
    this.documentElement.ownerDocument = this;
    this.body = new TestElement('body');
    this.body.ownerDocument = this;
    this.appendChild(this.documentElement);
    this.documentElement.appendChild(this.body);
  }
}

function deliver(node: TestNode | undefined, key: string, event: Event): void {
  if (!node) {
    return;
  }
  Object.defineProperty(event, 'currentTarget', { value: node, configurable: true });
  for (const listener of node.listeners.get(key) ?? []) {
    listener(event);
  }
}

function installTestDom(): TestDocument {
  const documentNode = new TestDocument();
  const windowNode = {
    document: documentNode,
    navigator: { userAgent: 'node' },
    location: { protocol: 'http:' },
    self: null as object | null,
    top: null as object | null,
    HTMLElement: TestElement,
    HTMLIFrameElement: class HTMLIFrameElement {},
    Element: TestElement,
    Node: TestNode,
    addEventListener() {
      return undefined;
    },
    removeEventListener() {
      return undefined;
    },
    getComputedStyle() {
      return { getPropertyValue: () => '' };
    },
    getSelection: () => null,
    requestAnimationFrame: (callback: FrameRequestCallback) => setTimeout(() => callback(0), 0),
    cancelAnimationFrame: (id: number) => clearTimeout(id),
  };
  windowNode.self = windowNode;
  windowNode.top = windowNode;
  documentNode.defaultView = windowNode;
  Object.assign(globalThis, {
    window: windowNode,
    document: documentNode,
    HTMLElement: TestElement,
    Element: TestElement,
    Node: TestNode,
    IS_REACT_ACT_ENVIRONMENT: true,
  });
  return documentNode;
}

const testDocument = installTestDom();
const { createRoot } = await import('react-dom/client');

const threeFieldLabel: MedicineBoxLabel = {
  lines: ['texto leído'],
  commercialName: 'NOMBRE EQUIVOCADO',
  activeIngredient: 'PRINCIPIO EQUIVOCADO',
  concentration: '1 mg',
  presentation: null,
  nationalCode: null,
};

function recognitionSuccess(label: MedicineBoxLabel, ocrDurationMs: number): RecognizeMedicineBoxResult {
  return {
    ok: true,
    value: {
      label,
      nationalCodeConflict: false,
      nationalCodeResolutionRequired: false,
      ocrNationalCode: label.nationalCode,
      barcodeNationalCode: null,
      barcodeNationalCodeCandidates: [],
      barcodeScanDiag: null,
      ocrDurationMs,
      recognitionMetrics: MEDICINE_BOX_RECOGNITION_METRICS_FIXTURE,
    },
  };
}

function clickButton(root: TestNode, label: string): void {
  const button = findButton(root, label);
  const event = new Event('click', { bubbles: true, cancelable: true });
  button.dispatchEvent(event);
}

function findButton(root: TestNode, label: string): TestElement {
  const found = findButtonOrNull(root, label);
  if (!found) {
    throw new Error(`No hay botón «${label}». Texto: ${root.textContent}`);
  }
  return found;
}

function findButtonOrNull(root: TestNode, label: string): TestElement | null {
  if (root instanceof TestElement && root.tagName === 'BUTTON' && !root.disabled) {
    const aria = root.getAttribute('aria-label');
    if (root.textContent.trim() === label || aria === label) {
      return root;
    }
  }
  for (const child of root.childNodes) {
    const found = findButtonOrNull(child, label);
    if (found) {
      return found;
    }
  }
  return null;
}

function mountHarness(recognitionAvailable = true) {
  const observations: MedicineBoxScanObservation[] = [];
  const captures: CaptureMedicineBoxImageResult[] = [];
  const recognitions: RecognizeMedicineBoxResult[] = [];
  const searches: Array<Result<CimaMedicineSummaryPage>> = [];
  const container = testDocument.createElement('div');
  testDocument.body.appendChild(container);
  const root = createRoot(container as unknown as HTMLElement);
  let closed = false;
  const props: MedicineBoxScanSessionProps = {
    recognitionAvailable,
    onClose: () => {
      closed = true;
    },
    onOpenPrivacyInfo: () => undefined,
    onManualRegister: () => undefined,
    onSelectCimaNregistro: () => undefined,
    onCaptureMedicineBoxImage: async () => {
      const next = captures.shift();
      if (!next) {
        throw new Error('Falta un resultado de captura');
      }
      return next;
    },
    onRecognizeMedicineBox: async () => {
      const next = recognitions.shift();
      if (!next) {
        throw new Error('Falta un resultado de reconocimiento');
      }
      return next;
    },
    onRecordScanTelemetry: async (observation) => {
      observations.push(observation);
      return { ok: true, value: undefined };
    },
    onDiscardMedicineBoxImage: async () => ({ ok: true, value: undefined }),
    onFindCimaMedicinesForLabel: async () => {
      const next = searches.shift();
      if (!next) {
        throw new Error('Falta un resultado de CIMA');
      }
      return next;
    },
  };
  return { observations, captures, recognitions, searches, container, root, props, wasClosed: () => closed };
}

async function renderSession(recognitionAvailable = true) {
  const harness = mountHarness(recognitionAvailable);
  await act(async () => {
    harness.root.render(createElement(MedicineBoxScanSession, harness.props));
  });
  return harness;
}

async function closeSession(harness: ReturnType<typeof mountHarness>): Promise<void> {
  await act(async () => {
    clickButton(harness.container, SCAN_CLOSE_LABEL);
    await Promise.resolve();
  });
  await act(async () => {
    harness.root.unmount();
    await new Promise<void>((resolve) => {
      queueMicrotask(resolve);
    });
  });
}

function capturedImage(id: string): CaptureMedicineBoxImageResult {
  const handle: MedicineBoxImageHandle = { id };
  return { ok: true, value: { handle, previewUri: `file://${id}` } };
}

function textMissing(): RecognizeMedicineBoxResult {
  return {
    ok: false,
    kind: 'VALIDATION',
    code: 'scan.text_missing',
    recognitionMetrics: MEDICINE_BOX_RECOGNITION_METRICS_FIXTURE,
  };
}

async function failRecognition(harness: ReturnType<typeof mountHarness>, id: string): Promise<void> {
  harness.captures.push(capturedImage(id));
  await act(async () => {
    clickButton(harness.container, SCAN_CAMERA_LABEL);
    await Promise.resolve();
  });
  harness.recognitions.push(textMissing());
  await act(async () => {
    clickButton(harness.container, SCAN_CONFIRM_PREVIEW_LABEL);
    await Promise.resolve();
  });
}

describe('MedicineBoxScanSession', () => {
  it('registra session_started al abrir el escaneo con reconocimiento', async () => {
    const harness = await renderSession();

    expect(harness.observations).toEqual([{ event: 'session_started', recognitionAvailable: true }]);
    await closeSession(harness);
  });

  it('registra dos intentos fallidos y session_failed al cerrar', async () => {
    const harness = await renderSession();
    await failRecognition(harness, 'uno');
    await failRecognition(harness, 'dos');
    await closeSession(harness);

    expect(harness.wasClosed()).toBe(true);
    expect(harness.observations).toEqual([
      { event: 'session_started', recognitionAvailable: true },
      {
        event: 'attempt_failed',
        recognitionAvailable: true,
        attemptIndex: 1,
        errorCode: 'scan.text_missing',
        captureSource: 'camera',
        ...MEDICINE_BOX_RECOGNITION_METRICS_FIXTURE,
      },
      {
        event: 'attempt_failed',
        recognitionAvailable: true,
        attemptIndex: 2,
        errorCode: 'scan.text_missing',
        captureSource: 'camera',
        ...MEDICINE_BOX_RECOGNITION_METRICS_FIXTURE,
      },
      {
        event: 'session_failed',
        recognitionAvailable: true,
        attemptCount: 2,
        succeededAttemptCount: 0,
        errorCode: 'scan.text_missing',
      },
    ]);
  });

  it('registra el intento que llega a revisión y session_completed al salir', async () => {
    const harness = await renderSession();
    harness.captures.push(capturedImage('ok'));
    await act(async () => {
      clickButton(harness.container, SCAN_CAMERA_LABEL);
      await Promise.resolve();
    });
    harness.recognitions.push(recognitionSuccess(threeFieldLabel, 40));
    await act(async () => {
      clickButton(harness.container, SCAN_CONFIRM_PREVIEW_LABEL);
      await Promise.resolve();
    });
    await closeSession(harness);

    expect(harness.observations).toHaveLength(3);
    expect(harness.observations[0]).toEqual({ event: 'session_started', recognitionAvailable: true });
    expect(harness.observations[1]).toMatchObject({
      event: 'attempt_succeeded',
      recognitionAvailable: true,
      attemptIndex: 1,
      recognizedFieldCount: 3,
      expectedFieldCount: 5,
      fieldFillRate: 0.6,
      captureSource: 'camera',
      ...MEDICINE_BOX_RECOGNITION_METRICS_FIXTURE,
    });
    expect((harness.observations[1] as { flowDurationMs?: number }).flowDurationMs).toEqual(
      expect.any(Number),
    );
    expect(harness.observations[2]).toEqual({
      event: 'session_completed',
      recognitionAvailable: true,
      attemptCount: 1,
      succeededAttemptCount: 1,
    });
  });

  it('registra consent.required como fallo de intento de escaneo', async () => {
    const harness = await renderSession();
    harness.captures.push({ ok: false, kind: 'CONFLICT', code: 'consent.required' });
    await act(async () => {
      clickButton(harness.container, SCAN_CAMERA_LABEL);
      await Promise.resolve();
    });
    await closeSession(harness);

    expect(harness.observations).toEqual([
      { event: 'session_started', recognitionAvailable: true },
      {
        event: 'attempt_failed',
        recognitionAvailable: true,
        attemptIndex: 1,
        errorCode: 'consent.required',
      },
      {
        event: 'session_failed',
        recognitionAvailable: true,
        attemptCount: 1,
        succeededAttemptCount: 0,
        errorCode: 'consent.required',
      },
    ]);
  });

  it('no anota intento ni cierre al descartar el selector de cámara', async () => {
    const harness = await renderSession();
    harness.captures.push({ cancelled: true });
    await act(async () => {
      clickButton(harness.container, SCAN_CAMERA_LABEL);
      await Promise.resolve();
    });

    expect(harness.observations).toEqual([{ event: 'session_started', recognitionAvailable: true }]);
    await closeSession(harness);
  });

  it('no registra un código cima cuando falla la búsqueda en revisión', async () => {
    const harness = await renderSession();
    harness.captures.push(capturedImage('cima'));
    await act(async () => {
      clickButton(harness.container, SCAN_CAMERA_LABEL);
      await Promise.resolve();
    });
    harness.recognitions.push(recognitionSuccess(threeFieldLabel, 12));
    await act(async () => {
      clickButton(harness.container, SCAN_CONFIRM_PREVIEW_LABEL);
      await Promise.resolve();
    });
    harness.searches.push({ ok: false, kind: 'UNAVAILABLE', code: 'cima.unavailable' });
    await act(async () => {
      clickButton(harness.container, SCAN_SEARCH_CIMA_LABEL);
      await Promise.resolve();
    });
    await closeSession(harness);

    const codes = harness.observations.flatMap((observation) =>
      'errorCode' in observation && observation.errorCode ? [observation.errorCode] : [],
    );
    expect(codes.some((code) => code.startsWith('cima.'))).toBe(false);
    expect(harness.observations.map((observation) => observation.event)).toEqual([
      'session_started',
      'attempt_succeeded',
      'session_completed',
    ]);
  });

  it('registra un único attempt_succeeded por sesión y un session_completed', async () => {
    const harness = await renderSession();
    for (let attempt = 0; attempt < 2; attempt += 1) {
      harness.captures.push(capturedImage(`fallo-${attempt}`));
      await act(async () => {
        clickButton(harness.container, SCAN_CAMERA_LABEL);
        await Promise.resolve();
      });
      harness.recognitions.push(textMissing());
      await act(async () => {
        clickButton(harness.container, SCAN_CONFIRM_PREVIEW_LABEL);
        await Promise.resolve();
      });
    }
    harness.captures.push(capturedImage('ok'));
    await act(async () => {
      clickButton(harness.container, SCAN_CAMERA_LABEL);
      await Promise.resolve();
    });
    harness.recognitions.push(recognitionSuccess(threeFieldLabel, 20));
    await act(async () => {
      clickButton(harness.container, SCAN_CONFIRM_PREVIEW_LABEL);
      await Promise.resolve();
    });
    await closeSession(harness);

    const succeeded = harness.observations.filter((observation) => observation.event === 'attempt_succeeded');
    const completed = harness.observations.filter((observation) => observation.event === 'session_completed');
    expect(succeeded).toHaveLength(1);
    expect(completed).toEqual([
      {
        event: 'session_completed',
        recognitionAvailable: true,
        attemptCount: 3,
        succeededAttemptCount: 1,
      },
    ]);
  });

  it('bloquea nuevos intentos tras alcanzar el límite de la sesión', async () => {
    const harness = await renderSession();
    for (let index = 0; index < MEDICINE_BOX_OCR_MAX_SESSION_ATTEMPTS; index += 1) {
      await failRecognition(harness, `fail-${index}`);
    }
    harness.captures.push(capturedImage('blocked'));
    await act(async () => {
      clickButton(harness.container, SCAN_CAMERA_LABEL);
      await Promise.resolve();
    });
    expect(harness.container.textContent).toContain(scanMessageForCode('scan.attempts_exceeded'));
    await closeSession(harness);
  });

  it('no registra observaciones cuando el reconocimiento no está disponible', async () => {
    const harness = await renderSession(false);
    expect(harness.observations).toEqual([]);
    await act(async () => {
      harness.root.unmount();
    });
  });
});
