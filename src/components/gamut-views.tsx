import { useEffect, useMemo, useRef, useState } from "react";
import type { KeyboardEvent as ReactKeyboardEvent, ReactElement } from "react";
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DirectionalLight,
  DoubleSide,
  EdgesGeometry,
  Float32BufferAttribute,
  Group,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshPhongMaterial,
  PerspectiveCamera,
  Scene,
  SphereGeometry,
  Vector3,
  WebGLRenderer,
} from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { ConvexGeometry } from "three/examples/jsm/geometries/ConvexGeometry.js";
import { ColourReadout } from "./colour-readout.js";
import { ColourSpacePicker } from "./colour-space-picker.js";
import { InfoPanel } from "./info-panel.js";
import {
  cmykKSlicePoints,
  isOutOfGamut,
  labVisibleGamutPoints,
  srgbGamutPoints,
  srgbToLab,
} from "../lib/colour-engine.js";
import type { GamutSpace, SrgbColor } from "../lib/colour-engine.js";
import {
  classifyLabGridCells,
  getCameraKeyAction,
  getKeyboardBindingRows,
  getMarkerPosition,
  toLabScenePosition,
} from "../lib/gamut-view-utils.js";
import type { GamutViewMode } from "../lib/gamut-view-utils.js";

interface RuntimeState {
  camera: PerspectiveCamera;
  controls: OrbitControls;
  initialCameraPosition: Vector3;
  initialTarget: Vector3;
  marker: Mesh;
}

interface GamutViewProps {
  description: string;
  mode: GamutViewMode;
  selectedColor: string;
  title: string;
}

interface ViewDefinition {
  description: string;
  mode: GamutViewMode;
  title: string;
}

const CAMERA_NEAR = 0.1;
const CAMERA_FAR = 100;
const CAMERA_FOV = 50;
const CAMERA_ROTATION_STEP = 0.12;
const CAMERA_ZOOM_IN_SCALE = 0.92;
const CAMERA_ZOOM_OUT_SCALE = 1.08;
const CMYK_K50 = 0.5;
const CMYK_SAMPLE_COUNT = 5;
const DEFAULT_COLOUR = "#e63946";
const HEX_RADIX = 16;
const LIGHT_INTENSITY_FILL = 0.5;
const LIGHT_INTENSITY_KEY = 0.8;
const LIGHTNESS_SLICES = 16;
const HUE_STEPS = 48;
const MARKER_RADIUS = 0.04;
const MARKER_SEGMENTS = 16;
const SCENE_BACKGROUND = "#0b1020";
const SRGB_BOUNDARY_SAMPLES = 6;
const SRGB_EDGE_COLOR = "#e5e7eb";

const BASE_CUBE_VERTICES: [number, number, number][] = [
  [-0.5, -0.5, -0.5],
  [0.5, -0.5, -0.5],
  [0.5, 0.5, -0.5],
  [-0.5, 0.5, -0.5],
  [-0.5, -0.5, 0.5],
  [0.5, -0.5, 0.5],
  [0.5, 0.5, 0.5],
  [-0.5, 0.5, 0.5],
];

const CUBE_INDICES = [
  0, 1, 2, 0, 2, 3, 4, 6, 5, 4, 7, 6, 0, 4, 5, 0, 5, 1, 3, 2, 6, 3, 6, 7, 1, 5, 6, 1, 6, 2, 0, 3, 7,
  0, 7, 4,
];

const normalizeToVector3 = (position: [number, number, number]): Vector3 =>
  new Vector3(position[0], position[1], position[2]);

const hexToSrgb = (hex: string): SrgbColor => ({
  b: parseInt(hex.slice(5, 7), HEX_RADIX) / 255,
  g: parseInt(hex.slice(3, 5), HEX_RADIX) / 255,
  r: parseInt(hex.slice(1, 3), HEX_RADIX) / 255,
});

const getGamutSpace = (mode: GamutViewMode): GamutSpace => {
  switch (mode) {
    case "CMYK": {
      return "CMYK";
    }

    case "LAB": {
      return "LAB_VISIBLE";
    }

    case "SRGB": {
      return "SRGB";
    }
  }
};

const createSrgbMeshGroup = (): Group => {
  const group = new Group();
  const geometry = new BufferGeometry();
  const colors: number[] = [];
  const positions: number[] = [];

  for (const [x, y, z] of BASE_CUBE_VERTICES) {
    positions.push(x, y, z);
    colors.push(x + 0.5, y + 0.5, z + 0.5);
  }

  geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setIndex(CUBE_INDICES);
  geometry.computeVertexNormals();

  const mesh = new Mesh(
    geometry,
    new MeshPhongMaterial({ opacity: 0.8, transparent: true, vertexColors: true }),
  );
  const edges = new LineSegments(
    new EdgesGeometry(geometry),
    new LineBasicMaterial({ color: new Color(SRGB_EDGE_COLOR) }),
  );

  group.add(mesh);
  group.add(edges);

  return group;
};

const createLabGroup = (): Group => {
  const group = new Group();
  const points = labVisibleGamutPoints(LIGHTNESS_SLICES, HUE_STEPS);
  const positions: number[] = [];

  for (const point of points) {
    const [x, y, z] = toLabScenePosition(point);

    positions.push(x, y, z);
  }

  const { inSrgbIndices, outSrgbIndices } = classifyLabGridCells(
    points,
    LIGHTNESS_SLICES,
    HUE_STEPS,
  );

  if (inSrgbIndices.length > 0) {
    const inGeo = new BufferGeometry();

    inGeo.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
    inGeo.setIndex(inSrgbIndices);
    inGeo.computeVertexNormals();
    group.add(
      new Mesh(
        inGeo,
        new MeshPhongMaterial({
          color: new Color("#60a5fa"),
          opacity: 0.65,
          side: DoubleSide,
          transparent: true,
        }),
      ),
    );
  }

  if (outSrgbIndices.length > 0) {
    const outGeo = new BufferGeometry();

    outGeo.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
    outGeo.setIndex(outSrgbIndices);
    outGeo.computeVertexNormals();
    group.add(
      new Mesh(
        outGeo,
        new MeshPhongMaterial({
          color: new Color("#475569"),
          opacity: 0.35,
          side: DoubleSide,
          transparent: true,
        }),
      ),
    );
    group.add(
      new LineSegments(
        new EdgesGeometry(outGeo),
        new LineBasicMaterial({ color: new Color("#64748b"), opacity: 0.6, transparent: true }),
      ),
    );
  }

  return group;
};

const createConvexLabMesh = (kValue: number, colorHex: string): Mesh => {
  const points = cmykKSlicePoints(kValue, CMYK_SAMPLE_COUNT);
  const vectors = points.map((point) => normalizeToVector3(toLabScenePosition(point)));

  return new Mesh(
    new ConvexGeometry(vectors),
    new MeshPhongMaterial({
      color: new Color(colorHex),
      opacity: 0.3,
      side: DoubleSide,
      transparent: true,
    }),
  );
};

const createCmykGroup = (): Group => {
  const group = new Group();

  // Reference mesh showing the sRGB gamut extent in L*a*b* space
  const srgbPoints = srgbGamutPoints(SRGB_BOUNDARY_SAMPLES);
  const srgbVectors = srgbPoints.map((p) => normalizeToVector3(toLabScenePosition(p)));
  const srgbGeo = new ConvexGeometry(srgbVectors);

  group.add(
    new Mesh(
      srgbGeo,
      new MeshPhongMaterial({
        color: new Color("#64748b"),
        opacity: 0.1,
        side: DoubleSide,
        transparent: true,
      }),
    ),
  );
  group.add(
    new LineSegments(
      new EdgesGeometry(srgbGeo),
      new LineBasicMaterial({ color: new Color("#94a3b8"), opacity: 0.35, transparent: true }),
    ),
  );

  group.add(createConvexLabMesh(0, "#f97316"));
  group.add(createConvexLabMesh(CMYK_K50, "#22d3ee"));

  return group;
};

const createGamutObject = (mode: GamutViewMode): Group => {
  switch (mode) {
    case "CMYK": {
      return createCmykGroup();
    }

    case "LAB": {
      return createLabGroup();
    }

    case "SRGB": {
      return createSrgbMeshGroup();
    }
  }
};

const applyZoomScale = (runtime: RuntimeState, factor: number): void => {
  const offset = runtime.camera.position.clone().sub(runtime.controls.target);

  offset.multiplyScalar(factor);
  runtime.camera.position.copy(runtime.controls.target).add(offset);
};

const handleCameraKeyAction = (runtime: RuntimeState, action: string): void => {
  switch (action) {
    case "RESET": {
      runtime.camera.position.copy(runtime.initialCameraPosition);
      runtime.controls.target.copy(runtime.initialTarget);
      break;
    }

    case "ROTATE_DOWN": {
      runtime.controls.rotateUp(-CAMERA_ROTATION_STEP);
      break;
    }

    case "ROTATE_LEFT": {
      runtime.controls.rotateLeft(CAMERA_ROTATION_STEP);
      break;
    }

    case "ROTATE_RIGHT": {
      runtime.controls.rotateLeft(-CAMERA_ROTATION_STEP);
      break;
    }

    case "ROTATE_UP": {
      runtime.controls.rotateUp(CAMERA_ROTATION_STEP);
      break;
    }

    case "ZOOM_IN": {
      applyZoomScale(runtime, CAMERA_ZOOM_IN_SCALE);
      break;
    }

    case "ZOOM_OUT": {
      applyZoomScale(runtime, CAMERA_ZOOM_OUT_SCALE);
      break;
    }

    default: {
      break;
    }
  }

  runtime.controls.update();
};

const GamutView = ({ description, mode, selectedColor, title }: GamutViewProps): ReactElement => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const runtimeRef = useRef<RuntimeState | null>(null);
  const keyboardRows = useMemo(() => getKeyboardBindingRows(), []);

  const selectedLab = srgbToLab(selectedColor);
  const selectedOutOfGamut = isOutOfGamut(selectedLab, getGamutSpace(mode));

  useEffect(() => {
    const canvas = canvasRef.current;

    if (canvas === null) {
      return;
    }

    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    const scene = new Scene();

    scene.background = new Color(SCENE_BACKGROUND);

    const camera = new PerspectiveCamera(CAMERA_FOV, width / height, CAMERA_NEAR, CAMERA_FAR);

    camera.position.set(2.4, 1.8, 2.6);

    const renderer = new WebGLRenderer({ antialias: true, canvas });

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height, false);

    const controls = new OrbitControls(camera, canvas);

    controls.enableDamping = true;
    controls.target.set(0, 0, 0);

    const keyLight = new DirectionalLight(new Color("#ffffff"), LIGHT_INTENSITY_KEY);

    keyLight.position.set(2, 3, 4);

    const fillLight = new DirectionalLight(new Color("#93c5fd"), LIGHT_INTENSITY_FILL);

    fillLight.position.set(-2, 1, -2);

    const marker = new Mesh(
      new SphereGeometry(MARKER_RADIUS, MARKER_SEGMENTS, MARKER_SEGMENTS),
      new MeshPhongMaterial({ color: new Color("#ffffff"), emissive: new Color("#aaaaaa") }),
    );

    scene.add(fillLight);
    scene.add(keyLight);
    scene.add(createGamutObject(mode));
    scene.add(marker);

    runtimeRef.current = {
      camera,
      controls,
      initialCameraPosition: camera.position.clone(),
      initialTarget: controls.target.clone(),
      marker,
    };

    let animationFrameId = 0;

    const renderFrame = (): void => {
      controls.update();
      renderer.render(scene, camera);
      animationFrameId = window.requestAnimationFrame(renderFrame);
    };

    const resize = (): void => {
      const nextWidth = canvas.clientWidth;
      const nextHeight = canvas.clientHeight;

      if (nextWidth === 0 || nextHeight === 0) {
        return;
      }

      camera.aspect = nextWidth / nextHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(nextWidth, nextHeight, false);
    };

    window.addEventListener("resize", resize);
    resize();
    renderFrame();

    return () => {
      window.cancelAnimationFrame(animationFrameId);
      window.removeEventListener("resize", resize);
      controls.dispose();
      renderer.dispose();
      runtimeRef.current = null;
    };
  }, [mode]);

  useEffect(() => {
    const runtime = runtimeRef.current;

    if (runtime === null) {
      return;
    }

    const srgb = hexToSrgb(selectedColor);
    const [x, y, z] = getMarkerPosition(mode, srgb);

    runtime.marker.position.set(x, y, z);
  }, [selectedColor, mode]);

  const onKeyDown = (event: ReactKeyboardEvent<HTMLElement>): void => {
    const runtime = runtimeRef.current;

    if (runtime === null) {
      return;
    }

    const action = getCameraKeyAction(event.key) ?? getCameraKeyAction(event.code);

    if (action === undefined) {
      return;
    }

    event.preventDefault();
    handleCameraKeyAction(runtime, action);
  };

  const statusClass = selectedOutOfGamut
    ? "gamut-status gamut-status--out"
    : "gamut-status gamut-status--in";
  const statusLabel = selectedOutOfGamut ? "Out of gamut" : "In gamut";
  const statusIcon = selectedOutOfGamut ? "!" : "\u2713";

  return (
    <section className="gamut-card" onKeyDown={onKeyDown} tabIndex={0}>
      <header className="gamut-card__header">
        <h2>{title}</h2>
        <p>{description}</p>
        <div aria-label={`Selected colour: ${statusLabel}`} className={statusClass} role="status">
          <span aria-hidden="true" className="gamut-status__icon">
            {statusIcon}
          </span>
          <span className="gamut-status__text">{statusLabel}</span>
        </div>
      </header>
      <canvas
        aria-label={`${title} interactive view`}
        className="gamut-card__canvas"
        ref={canvasRef}
      />
      <dl className="gamut-card__keys">
        {keyboardRows.map((row) => (
          <div key={row.action}>
            <dt>{row.action}</dt>
            <dd>{row.keys}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
};

const VIEW_DEFINITIONS: ViewDefinition[] = [
  {
    description: "Interactive unit cube with per-vertex sRGB colouring.",
    mode: "SRGB",
    title: "sRGB gamut",
  },
  {
    description: "Approximate visible CIE L*a*b* boundary surface.",
    mode: "LAB",
    title: "CIE L*a*b* gamut",
  },
  {
    description: "Projected CMYK gamut hulls for K=0 and K=50%.",
    mode: "CMYK",
    title: "CMYK K-slices",
  },
];

const GamutViews = (): ReactElement => {
  const [selectedColor, setSelectedColor] = useState(DEFAULT_COLOUR);
  const [isPanelOpen, setIsPanelOpen] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);

  const closePanel = (): void => {
    setIsPanelOpen(false);
    toggleRef.current?.focus();
  };

  return (
    <div>
      <div className="gamut-controls">
        <ColourSpacePicker onChange={setSelectedColor} value={selectedColor} />
        <ColourReadout hex={selectedColor} />
        <button
          aria-controls="info-panel"
          aria-expanded={isPanelOpen}
          className="panel-toggle"
          onClick={() => {
            setIsPanelOpen(true);
          }}
          ref={toggleRef}
          type="button"
        >
          Colour theory
        </button>
      </div>
      <div className="gamut-layout">
        {VIEW_DEFINITIONS.map((view) => (
          <GamutView
            description={view.description}
            key={view.title}
            mode={view.mode}
            selectedColor={selectedColor}
            title={view.title}
          />
        ))}
      </div>
      <InfoPanel isOpen={isPanelOpen} onClose={closePanel} />
    </div>
  );
};

export { GamutViews };
