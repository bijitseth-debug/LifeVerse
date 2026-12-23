
import * as THREE from "../libraries/three/three.module.js";

// ======================================
// LIFEVERSE — MAIN ENTRY POINT
// ======================================

const loadingScreen = document.getElementById("loading-screen");
const loadingProgress = document.getElementById("loading-progress");
const gameCanvas = document.getElementById("game-canvas");

let scene;
let camera;
let renderer;
let testObject;

function updateLoadingProgress(value) {
    if (loadingProgress) {
        loadingProgress.style.width = `${value}%`;
    }
}

function createScene() {
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x87ceeb);

    camera = new THREE.PerspectiveCamera(
        65,
        window.innerWidth / window.innerHeight,
        0.1,
        500
    );

    camera.position.set(0, 4, 8);
    camera.lookAt(0, 0, 0);

    renderer = new THREE.WebGLRenderer({
        antialias: false,
        powerPreference: "high-performance"
    });

    renderer.setPixelRatio(
        Math.min(window.devicePixelRatio, 1.5)
    );

    renderer.setSize(
        window.innerWidth,
        window.innerHeight
    );

    gameCanvas.appendChild(renderer.domElement);

    updateLoadingProgress(30);
}

function createLighting() {
    const ambientLight = new THREE.AmbientLight(
        0xffffff,
        1.5
    );

    scene.add(ambientLight);

    const sunlight = new THREE.DirectionalLight(
        0xffffff,
        2
    );

    sunlight.position.set(5, 10, 5);
    scene.add(sunlight);

    updateLoadingProgress(55);
}

function createTestWorld() {
    const groundGeometry = new THREE.PlaneGeometry(
        100,
        100
    );

    const groundMaterial = new THREE.MeshStandardMaterial({
        color: 0x4b9952,
        roughness: 1
    });

    const ground = new THREE.Mesh(
        groundGeometry,
        groundMaterial
    );

    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -1;
    scene.add(ground);

    const objectGeometry = new THREE.BoxGeometry(
        1.5,
        1.5,
        1.5
    );

    const objectMaterial = new THREE.MeshStandardMaterial({
        color: 0x02f9fd,
        roughness: 0.5
    });

    testObject = new THREE.Mesh(
        objectGeometry,
        objectMaterial
    );

    scene.add(testObject);

    updateLoadingProgress(80);
}

function animate() {
    requestAnimationFrame(animate);

    if (testObject) {
        testObject.rotation.y += 0.01;
        testObject.rotation.x += 0.004;
    }

    renderer.render(scene, camera);
}

function handleResize() {
    if (!camera || !renderer) return;

    camera.aspect =
        window.innerWidth / window.innerHeight;

    camera.updateProjectionMatrix();

    renderer.setSize(
        window.innerWidth,
        window.innerHeight
    );
}

function startGame() {
    try {
        updateLoadingProgress(10);

        createScene();
        createLighting();
        createTestWorld();

        updateLoadingProgress(100);

        animate();

        if (loadingScreen) {
            loadingScreen.style.display = "none";
        }

        window.addEventListener("resize", handleResize);

        console.log("LifeVerse engine initialised.");
    } catch (error) {
        console.error("LifeVerse initialisation failed:", error);

        if (loadingScreen) {
            loadingScreen.innerHTML =
                "<h2>LifeVerse could not start</h2><p>Check the browser console for errors.</p>";
        }
    }
}

startGame();
