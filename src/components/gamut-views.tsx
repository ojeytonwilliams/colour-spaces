import { useEffect, useMemo, useRef } from "react";
import type { KeyboardEvent as ReactKeyboardEvent, ReactElement } from "react";
import {
  BufferGeometry,
  Color,
  DirectionalLight,
  DoubleSide,
  EdgesGeometry,
  Float32BufferAttribute,
  Group,
  Line,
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
import type { Material } from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { ConvexGeometry } from "three/examples/jsm/geometries/ConvexGeometry.js";
import {
  cmykKSlicePoints,
  hslToSrgb,
  isOutOfGamut,
  srgbGamutPoints,
} from "../lib/colour-engine.js";
import type { CanonicalColour, GamutSpace } from "../lib/colour-engine.js";
import {
  getCameraKeyAction,
  getKeyboardBindingRows,
  getLabAxisDefinitions,
  getMarkerPosition,
  partitionByGamut,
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
  canonical: CanonicalColour;
  description: string;
  mode: GamutViewMode;
  title: string;
}

const CONVEX_MIN_POINTS = 4;
const HSL_CYLINDER_FILL_OPACITY = 0.8;
const HSL_CYLINDER_H_SEGMENTS = 36;
const HSL_CYLINDER_L_SEGMENTS = 16;
const HSL_CYLINDER_RADIUS = 0.5;
const HSL_DEGREES_TO_RADIANS = Math.PI / 180;
const HSL_HEIGHT_OFFSET = 0.5;
const LAB_AXIS_OPACITY = 0.8;
const LAB_SRGB_HULL_EDGE_COLOR = "#93c5fd";
const LAB_SRGB_HULL_EDGE_OPACITY = 0.85;
const LAB_SRGB_HULL_FILL_OPACITY = 0.3;
const CAMERA_NEAR = 0.1;
const CAMERA_FAR = 100;
const CAMERA_FOV = 50;
const CAMERA_ROTATION_STEP = 0.12;
const CAMERA_ZOOM_IN_SCALE = 0.92;
const CAMERA_ZOOM_OUT_SCALE = 1.08;
const CMYK_IN_SRGB_FILL_OPACITY = 0.3;
const CMYK_K50 = 0.5;
const CMYK_OUT_SRGB_EDGE_OPACITY = 0.6;
const CMYK_OUT_SRGB_FILL_OPACITY = 0.25;
const CMYK_SAMPLE_COUNT = 5;
const LIGHT_INTENSITY_FILL = 0.5;
const LIGHT_INTENSITY_KEY = 0.8;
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

const tupleToVector3 = (position: [number, number, number]): Vector3 =>
  new Vector3(position[0], position[1], position[2]);

const getGamutSpace = (mode: GamutViewMode): GamutSpace => {
  switch (mode) {
    case "CMYK": {
      return "CMYK";
    }

    case "HSL":
    case "LAB":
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

const createSrgbConvexGeometry = (): ConvexGeometry => {
  const srgbPoints = srgbGamutPoints(SRGB_BOUNDARY_SAMPLES);
  const srgbVectors = srgbPoints.map((p) => tupleToVector3(toLabScenePosition(p)));

  return new ConvexGeometry(srgbVectors);
};

const createLabAxisGroup = (): Group => {
  const group = new Group();

  for (const axis of getLabAxisDefinitions()) {
    const geometry = new BufferGeometry();
    const from = toLabScenePosition(axis.from);
    const to = toLabScenePosition(axis.to);

    geometry.setAttribute("position", new Float32BufferAttribute([...from, ...to], 3));
    group.add(
      new Line(
        geometry,
        new LineBasicMaterial({
          color: new Color(axis.color),
          depthTest: false,
          opacity: LAB_AXIS_OPACITY,
          transparent: true,
        }),
      ),
    );
  }

  return group;
};

const createLabGroup = (): Group => {
  const group = new Group();
  const srgbGeo = createSrgbConvexGeometry();

  group.add(
    new Mesh(
      srgbGeo,
      new MeshPhongMaterial({
        color: new Color("#3b82f6"),
        opacity: LAB_SRGB_HULL_FILL_OPACITY,
        side: DoubleSide,
        transparent: true,
      }),
    ),
  );
  group.add(
    new LineSegments(
      new EdgesGeometry(srgbGeo),
      new LineBasicMaterial({
        color: new Color(LAB_SRGB_HULL_EDGE_COLOR),
        opacity: LAB_SRGB_HULL_EDGE_OPACITY,
        transparent: true,
      }),
    ),
  );

  group.add(createLabAxisGroup());

  return group;
};

const addSegmentedCmykSlice = (group: Group, kValue: number, inColor: string): void => {
  const points = cmykKSlicePoints(kValue, CMYK_SAMPLE_COUNT);
  const { inSrgb, outSrgb } = partitionByGamut(points);

  if (inSrgb.length >= CONVEX_MIN_POINTS) {
    const vectors = inSrgb.map((p) => tupleToVector3(toLabScenePosition(p)));

    group.add(
      new Mesh(
        new ConvexGeometry(vectors),
        new MeshPhongMaterial({
          color: new Color(inColor),
          opacity: CMYK_IN_SRGB_FILL_OPACITY,
          side: DoubleSide,
          transparent: true,
        }),
      ),
    );
  }

  if (outSrgb.length >= CONVEX_MIN_POINTS) {
    const vectors = outSrgb.map((p) => tupleToVector3(toLabScenePosition(p)));
    const outGeo = new ConvexGeometry(vectors);

    group.add(
      new Mesh(
        outGeo,
        new MeshPhongMaterial({
          color: new Color("#475569"),
          opacity: CMYK_OUT_SRGB_FILL_OPACITY,
          side: DoubleSide,
          transparent: true,
        }),
      ),
    );
    group.add(
      new LineSegments(
        new EdgesGeometry(outGeo),
        new LineBasicMaterial({
          color: new Color("#64748b"),
          opacity: CMYK_OUT_SRGB_EDGE_OPACITY,
          transparent: true,
        }),
      ),
    );
  }
};

const createCmykGroup = (): Group => {
  const group = new Group();

  // Reference mesh showing the sRGB gamut extent in L*a*b* space
  const srgbGeo = createSrgbConvexGeometry();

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

  addSegmentedCmykSlice(group, 0, "#f97316");
  addSegmentedCmykSlice(group, CMYK_K50, "#22d3ee");

  return group;
};

const createHslCylinderGroup = (): Group => {
  const group = new Group();
  const hSteps = HSL_CYLINDER_H_SEGMENTS;
  const lSteps = HSL_CYLINDER_L_SEGMENTS;
  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];

  for (let li = 0; li <= lSteps; li += 1) {
    const l = li / lSteps;
    const y = l - HSL_HEIGHT_OFFSET;

    for (let hi = 0; hi < hSteps; hi += 1) {
      const h = (hi / hSteps) * 360;
      const radians = h * HSL_DEGREES_TO_RADIANS;

      positions.push(
        HSL_CYLINDER_RADIUS * Math.cos(radians),
        y,
        HSL_CYLINDER_RADIUS * Math.sin(radians),
      );

      const srgb = hslToSrgb({ h, l, s: 1 });

      colors.push(srgb.r, srgb.g, srgb.b);
    }
  }

  for (let li = 0; li < lSteps; li += 1) {
    for (let hi = 0; hi < hSteps; hi += 1) {
      const curr = li * hSteps + hi;
      const next = li * hSteps + ((hi + 1) % hSteps);
      const currUp = (li + 1) * hSteps + hi;
      const nextUp = (li + 1) * hSteps + ((hi + 1) % hSteps);

      indices.push(curr, next, currUp);
      indices.push(next, nextUp, currUp);
    }
  }

  const geometry = new BufferGeometry();

  geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();

  group.add(
    new Mesh(
      geometry,
      new MeshPhongMaterial({
        opacity: HSL_CYLINDER_FILL_OPACITY,
        side: DoubleSide,
        transparent: true,
        vertexColors: true,
      }),
    ),
  );

  return group;
};

const createGamutObject = (mode: GamutViewMode): Group => {
  switch (mode) {
    case "CMYK": {
      return createCmykGroup();
    }

    case "HSL": {
      return createHslCylinderGroup();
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

const GamutView = ({ canonical, description, mode, title }: GamutViewProps): ReactElement => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const runtimeRef = useRef<RuntimeState | null>(null);
  const keyboardRows = useMemo(() => getKeyboardBindingRows(), []);

  const selectedOutOfGamut = isOutOfGamut(canonical.lab, getGamutSpace(mode));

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
      scene.traverse((object) => {
        if (object instanceof Mesh || object instanceof LineSegments || object instanceof Line) {
          const geo = object.geometry as BufferGeometry;
          geo.dispose();
          const mat = object.material as Material | Material[];
          if (Array.isArray(mat)) {
            for (const m of mat) {
              m.dispose();
            }
          } else {
            mat.dispose();
          }
        }
      });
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

    const [x, y, z] = getMarkerPosition(mode, canonical);

    runtime.marker.position.set(x, y, z);
  }, [canonical, mode]);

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

export { GamutView };
export type { GamutViewProps };
