import { useState, useEffect, useRef } from "react";
import "./App.css";
import * as THREE from "three";

const INITIAL_TASKS = [
  { id: 1, name: "mi tarea 1", done: false },
  { id: 2, name: "mi tarea 2", done: false },
  { id: 3, name: "mi tarea 3", done: false },
  { id: 4, name: "mi tarea 4", done: false },
  { id: 5, name: "mi tarea 5", done: false },
];

/* ─── THREE.JS BACKGROUND ─── */
function useThreeBackground(canvasRef) {
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 100);
    camera.position.z = 5;

    // --- Floating geometric shapes ---
    const shapes = [];
    const geometries = [
      new THREE.OctahedronGeometry(0.5, 0),
      new THREE.TetrahedronGeometry(0.45, 0),
      new THREE.IcosahedronGeometry(0.4, 0),
      new THREE.DodecahedronGeometry(0.4, 0),
      new THREE.TorusGeometry(0.3, 0.1, 8, 16),
    ];

    const colors = [0x7c3aed, 0x06b6d4, 0xf472b6, 0xa78bfa, 0x38bdf8];

    for (let i = 0; i < 22; i++) {
      const geo = geometries[i % geometries.length];
      const mat = new THREE.MeshStandardMaterial({
        color: colors[i % colors.length],
        wireframe: i % 3 === 0,
        metalness: 0.7,
        roughness: 0.2,
        transparent: true,
        opacity: 0.55 + Math.random() * 0.35,
        emissive: colors[i % colors.length],
        emissiveIntensity: 0.15,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(
        (Math.random() - 0.5) * 18,
        (Math.random() - 0.5) * 12,
        (Math.random() - 0.5) * 8 - 2
      );
      const s = 0.4 + Math.random() * 0.8;
      mesh.scale.setScalar(s);
      mesh.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
      shapes.push({
        mesh,
        rx: (Math.random() - 0.5) * 0.008,
        ry: (Math.random() - 0.5) * 0.012,
        vy: (Math.random() - 0.5) * 0.002,
      });
      scene.add(mesh);
    }

    // --- Lights ---
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.3);
    scene.add(ambientLight);

    const pointLight1 = new THREE.PointLight(0x7c3aed, 4, 20);
    pointLight1.position.set(-4, 4, 3);
    scene.add(pointLight1);

    const pointLight2 = new THREE.PointLight(0x06b6d4, 4, 20);
    pointLight2.position.set(4, -4, 3);
    scene.add(pointLight2);

    const pointLight3 = new THREE.PointLight(0xf472b6, 2, 15);
    pointLight3.position.set(0, 0, -4);
    scene.add(pointLight3);

    // --- Particle field ---
    const particleGeo = new THREE.BufferGeometry();
    const count = 600;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count * 3; i++) positions[i] = (Math.random() - 0.5) * 30;
    particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const particleMat = new THREE.PointsMaterial({
      color: 0xa78bfa,
      size: 0.04,
      transparent: true,
      opacity: 0.55,
    });
    const particles = new THREE.Points(particleGeo, particleMat);
    scene.add(particles);

    // --- Mouse parallax ---
    let mouse = { x: 0, y: 0 };
    const onMouseMove = (e) => {
      mouse.x = (e.clientX / window.innerWidth - 0.5) * 2;
      mouse.y = -(e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener('mousemove', onMouseMove);

    // --- Resize ---
    const onResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener('resize', onResize);

    // --- Animate ---
    let frame;
    let t = 0;
    const animate = () => {
      frame = requestAnimationFrame(animate);
      t += 0.005;

      shapes.forEach(({ mesh, rx, ry, vy }, i) => {
        mesh.rotation.x += rx;
        mesh.rotation.y += ry;
        mesh.position.y += Math.sin(t + i) * 0.0015;
      });

      particles.rotation.y += 0.0003;
      particles.rotation.x += 0.0001;

      // Subtle camera parallax
      camera.position.x += (mouse.x * 0.4 - camera.position.x) * 0.04;
      camera.position.y += (mouse.y * 0.3 - camera.position.y) * 0.04;
      camera.lookAt(scene.position);

      // Light pulse
      pointLight1.intensity = 4 + Math.sin(t * 1.5) * 1.5;
      pointLight2.intensity = 4 + Math.cos(t * 1.2) * 1.5;

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
    };
  }, [canvasRef]);
}

/* ─── APP ─── */
export default function App() {
  const [tasks, setTasks] = useState(INITIAL_TASKS);
  const [newTask, setNewTask] = useState("");
  const [contador, setContador] = useState(0);
  const canvasRef = useRef(null);

  useThreeBackground(canvasRef);

  const toggleTask = (id) =>
    setTasks(tasks.map(t => t.id === id ? { ...t, done: !t.done } : t));

  const deleteTask = (id) =>
    setTasks(tasks.filter(t => t.id !== id));

  const addTask = () => {
    if (!newTask.trim()) return;
    setTasks([...tasks, { id: Date.now(), name: newTask.trim(), done: false }]);
    setNewTask("");
  };

  const done = tasks.filter(t => t.done).length;
  const total = tasks.length;
  const progress = total === 0 ? 0 : Math.round((done / total) * 100);

  return (
    <>
      <canvas id="bg-canvas" ref={canvasRef} />

      <div className="wrapper">
        <div className="card">

          <div className="header">
            <h2>
              Haz completado{" "}
              <span>{done} de {total}</span>
            </h2>
            <p>
              {total === 0
                ? "// sin tareas"
                : done === total
                ? "¡Todo listo! 🎉"
                : `${total - done} tarea${total - done !== 1 ? "s" : ""} pendiente${total - done !== 1 ? "s" : ""}`}
            </p>
          </div>

          <div className="progress-bar">
            <div className="progress-fill" style={{ width: `${progress}%` }} />
          </div>

          <div className="add-section">
            <input
              value={newTask}
              onChange={e => setNewTask(e.target.value)}
              onKeyDown={e => e.key === "Enter" && addTask()}
              placeholder="Escribe una nueva tarea..."
            />
            <button className="btn-add" onClick={addTask}>+</button>
          </div>

          <div className="task-list">
            {total === 0 && (
              <div className="empty">// no hay tareas. ¡agrega una arriba!</div>
            )}
            {tasks.map((task, i) => (
              <div
                className="task-row"
                key={task.id}
                style={{ animationDelay: `${i * 0.06}s` }}
              >
                <button
                  className={`check-btn${task.done ? " done" : ""}`}
                  onClick={() => toggleTask(task.id)}
                >
                  <span>✓</span>
                </button>
                <span className={`task-name${task.done ? " done" : ""}`}>
                  {task.name}
                </span>
                <button className="del-btn" onClick={() => deleteTask(task.id)}>
                  ✕
                </button>
              </div>
            ))}
          </div>

          <div className="footer">
            <span>clicks → {contador}</span>
            <button
              className="click-btn"
              onClick={() => {
                setContador(c => c + 1);
                console.log(`Diste click ${contador + 1} veces`);
              }}
            >
              CLICK
            </button>
          </div>

        </div>
      </div>
    </>
  );
}