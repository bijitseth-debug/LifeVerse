import * as THREE from "../libraries/three/three.module.js";

// ======================================
// LIFEVERSE — MAIN ENTRY POINT
// ======================================

const loadingScreen = document.getElementById("loading-screen");
const loadingProgress = document.getElementById("loading-progress");
const gameCanvas = document.getElementById("game-canvas");

const joystick = document.getElementById("virtual-joystick");
const joystickKnob = document.getElementById("joystick-knob");

let scene;
let camera;
let renderer;
let testObject;

const movement = {
    x: 0,
    y: 0
};

const MOVEMENT_SPEED = 4;
const JOYSTICK_DEAD_ZONE = 0.08;

let lastFrameTime = 0;
let activePointerId = null;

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

// ======================================
// VIRTUAL JOYSTICK
// ======================================

function updateJoystick(event) {
    if (!joystick || !joystickKnob) return;

    const rect = joystick.getBoundingClientRect();

    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    const maxDistance = rect.width * 0.32;

    let dx = event.clientX - centerX;
    let dy = event.clientY - centerY;

    const distance = Math.sqrt(dx * dx + dy * dy);

    if (distance > maxDistance) {
        const scale = maxDistance / distance;
        dx *= scale;
        dy *= scale;
    }

    const knobX = dx;
    const knobY = dy;

    joystickKnob.style.left =
        `calc(50% + ${knobX}px)`;

    joystickKnob.style.top =
        `calc(50% + ${knobY}px)`;

    movement.x = knobX / maxDistance;
    movement.y = knobY / maxDistance;

    if (Math.abs(movement.x) < JOYSTICK_DEAD_ZONE) {
        movement.x = 0;
    }

    if (Math.abs(movement.y) < JOYSTICK_DEAD_ZONE) {
        movement.y = 0;
    }
}

function resetJoystick() {
    activePointerId = null;

    movement.x = 0;
    movement.y = 0;

    if (joystickKnob) {
        joystickKnob.style.left = "50%";
        joystickKnob.style.top = "50%";
    }
}

function setupJoystick() {
    if (!joystick || !joystickKnob) {
        console.warn("Joystick elements not found.");
        return;
    }

    joystick.addEventListener("pointerdown", (event) => {
        if (activePointerId !== null) return;

        event.preventDefault();

        activePointerId = event.pointerId;

        joystick.setPointerCapture(event.pointerId);

        updateJoystick(event);
    });

    joystick.addEventListener("pointermove", (event) => {
        if (event.pointerId !== activePointerId) return;

        event.preventDefault();
        updateJoystick(event);
    });

    joystick.addEventListener("pointerup", (event) => {
        if (event.pointerId !== activePointerId) return;

        resetJoystick();
    });

    joystick.addEventListener("pointercancel", (event) => {
        if (event.pointerId !== activePointerId) return;

        resetJoystick();
    });

    joystick.addEventListener("lostpointercapture", () => {
        resetJoystick();
    });
}

// ======================================
// GAME LOOP
// ======================================

function animate(currentTime = 0) {
    requestAnimationFrame(animate);

    const deltaTime = lastFrameTime
        ? Math.min((currentTime - lastFrameTime) / 1000, 0.05)
        : 0;

    lastFrameTime = currentTime;

    if (testObject) {
        testObject.position.x +=
            movement.x * MOVEMENT_SPEED * deltaTime;

        testObject.position.z +=
            movement.y * MOVEMENT_SPEED * deltaTime;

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

// ======================================
// START GAME
// ======================================

function startGame() {
    try {
        updateLoadingProgress(10);

        createScene();
        createLighting();
        createTestWorld();

        setupJoystick();

        updateLoadingProgress(100);

        animate();

        if (loadingScreen) {
            loadingScreen.style.display = "none";
        }

        window.addEventListener("resize", handleResize);

        console.log("LifeVerse engine initialised.");
        console.log("Virtual joystick initialised.");

    } catch (error) {
        console.error("LifeVerse initialisation failed:", error);

        if (loadingScreen) {
            loadingScreen.innerHTML =
                "<h2>LifeVerse could not start</h2><p>Check the browser console for errors.</p>";
        }
    }
}

startGame();
