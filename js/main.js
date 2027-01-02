import * as THREE from "../libraries/three/three.module.js";
import { GLTFLoader } from "../libraries/three/addons/loaders/GLTFLoader.js";

// ======================================
// LIFEVERSE — MAIN ENTRY POINT
// ======================================

const loadingScreen = document.getElementById("loading-screen");
const loadingProgress = document.getElementById("loading-progress");
const gameCanvas = document.getElementById("game-canvas");

const orientationScreen = document.getElementById("orientation-screen");
const landscapeButton = document.getElementById("landscape-button");

const joystick = document.getElementById("virtual-joystick");
const joystickKnob = document.getElementById("joystick-knob");

const cameraTouchArea = document.getElementById("camera-touch-area");
const actionButton = document.getElementById("action-button");
const sprintButton = document.getElementById("sprint-button");

let scene;
let camera;
let renderer;
let testObject;

let playerCharacter = null;
let animationMixer = null;
let characterAnimations = {};
let activeAnimation = null;
let characterLoaded = false;
const movement = {
    x: 0,
    y: 0
};

const MOVEMENT_SPEED = 4;
const JOYSTICK_DEAD_ZONE = 0.08;

// Independent pointer tracking.
let joystickPointerId = null;
let cameraPointerId = null;
let actionPointerId = null;
let sprintPointerId = null;
let sprintPressed = false;
let actionPressed = false;

let lastFrameTime = 0;

// ======================================
// THIRD-PERSON CAMERA SETTINGS
// ======================================

let cameraYaw = 0;
let cameraPitch = 0.35;

const CAMERA_DISTANCE = 7;
const CAMERA_SENSITIVITY = 0.006;

const CAMERA_MIN_PITCH = -0.1;
const CAMERA_MAX_PITCH = 1.0;

// ======================================
// LOADING
// ======================================

function updateLoadingProgress(value) {
    if (loadingProgress) {
        loadingProgress.style.width = `${value}%`;
    }
}

// ======================================
// LANDSCAPE ORIENTATION
// ======================================

function isLandscape() {
    return window.innerWidth > window.innerHeight;
}

function updateOrientation() {
    if (!orientationScreen) return;

    orientationScreen.classList.toggle(
        "visible",
        !isLandscape()
    );
}

async function requestLandscapeMode() {
    try {
        if (!document.fullscreenElement) {
            if (document.documentElement.requestFullscreen) {
                await document.documentElement.requestFullscreen();
            }
        }

        if (
            screen.orientation &&
            screen.orientation.lock
        ) {
            await screen.orientation.lock("landscape");
        }

    } catch (error) {
        console.warn(
            "Automatic landscape lock unavailable. Rotate your phone manually.",
            error
        );
    }

    updateOrientation();
}

function setupOrientation() {
    updateOrientation();

    if (landscapeButton) {
        landscapeButton.addEventListener(
            "click",
            requestLandscapeMode
        );
    }

    window.addEventListener("resize", updateOrientation);

    window.addEventListener(
        "orientationchange",
        updateOrientation
    );

    if (screen.orientation) {
        screen.orientation.addEventListener(
            "change",
            updateOrientation
        );
    }
}

// ======================================
// THREE.JS SCENE
// ======================================

function createScene() {
    scene = new THREE.Scene();

    scene.background = new THREE.Color(0x87ceeb);

    camera = new THREE.PerspectiveCamera(
        65,
        window.innerWidth / window.innerHeight,
        0.1,
        500
    );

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

// ======================================
// LIGHTING
// ======================================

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
// ======================================
// PLAYER CHARACTER LOADER
// ======================================

function loadPlayerCharacter() {
    return new Promise((resolve) => {
        const loader = new GLTFLoader();

        loader.load(
            new URL("../assets/characters/man-base-character-pack.glb", import.meta.url).href,

            (gltf) => {
                playerCharacter = gltf.scene;

                playerCharacter.position.set(0, 0, 0);

                playerCharacter.scale.setScalar(1);

                playerCharacter.traverse((child) => {
                    if (child.isMesh) {
                        child.castShadow = true;
                        child.receiveShadow = true;
                    }
                });

                scene.add(playerCharacter);

                animationMixer = new THREE.AnimationMixer(
                    playerCharacter
                );

                
gltf.animations.forEach((clip) => {
    const name = clip.name.toLowerCase();
    const normalizedName = name.replace(/[^a-z]/g, "");

    if (normalizedName.includes("sittingidle") ||
        normalizedName.includes("seated")) {
        characterAnimations.sittingIdle = clip;
    } else if (normalizedName.includes("sitdown")) {
        characterAnimations.sitDown = clip;
    } else if (normalizedName.includes("standup")) {
        characterAnimations.standUp = clip;
    } else if (normalizedName.includes("pickupobject") ||
               normalizedName.includes("pickupfromtable")) {
        characterAnimations.pickUpObject = clip;
    } else if (normalizedName.includes("landing")) {
        characterAnimations.landing = clip;
    } else if (normalizedName.includes("jump")) {
        characterAnimations.jump = clip;
    } else if (normalizedName.includes("sprint")) {
        characterAnimations.sprint = clip;
    } else if (normalizedName.includes("run") ||
               normalizedName.includes("jog")) {
        characterAnimations.run = clip;
    } else if (normalizedName.includes("walk")) {
        characterAnimations.walk = clip;
    } else if (normalizedName.includes("wave")) {
        characterAnimations.wave = clip;
    } else if (normalizedName.includes("idle")) {
        characterAnimations.idle = clip;
    }
});
                

                const animationName =
    length > 0.1 ? "walk" : "idle";

playCharacterAnimation(animationName);

resolve(true);
            },
            (progress) => {
                if (progress.total > 0) {
                    const percentage =
                        (progress.loaded / progress.total) * 100;

                    console.log(
                        `Character loading: ${percentage.toFixed(0)}%`
                    );
                }
            },

            (error) => {
                console.error(
                    "Character loading failed:",
                    error
                );

                resolve(false);
            }
        );
    });
}
// ======================================
// CHARACTER ANIMATION CONTROLLER
// ======================================


function playCharacterAnimation(name, fadeDuration = 0.2) {
    if (!characterLoaded || !animationMixer) return;

    const clip = characterAnimations[name];

    if (!clip) {
        console.warn(`Animation not found: ${name}`);
        return;
    }

    const priorities = {
        idle: 0,
        walk: 0,
        run: 0,
        sprint: 0,
        jump: 2,
        landing: 2,
        wave: 2,
        pickUpObject: 2,
        sitDown: 3,
        sittingIdle: 3,
        standUp: 3
    };

    const loopingAnimations = [
        "idle",
        "walk",
        "run",
        "sprint",
        "sittingIdle"
    ];

    const nextPriority = priorities[name] ?? 0;
    const currentPriority =
        playCharacterAnimation.currentPriority ?? -1;

    if (
        activeAnimation &&
        activeAnimation.isRunning() &&
        nextPriority < currentPriority
    ) {
        return;
    }

    const nextAction = animationMixer.clipAction(clip);

    if (activeAnimation === nextAction) return;

    if (!playCharacterAnimation.listenerMixer) {
        animationMixer.addEventListener("finished", (event) => {
            if (activeAnimation === event.action) {
                event.action.fadeOut(0.15);
                activeAnimation = null;
                playCharacterAnimation.currentName = null;
                playCharacterAnimation.currentPriority = -1;
            }
        });

        playCharacterAnimation.listenerMixer = animationMixer;
    }

    if (activeAnimation) {
        activeAnimation.fadeOut(fadeDuration);
    }

    const shouldLoop = loopingAnimations.includes(name);

    nextAction.reset();
    nextAction.enabled = true;
    nextAction.setEffectiveTimeScale(1);
    nextAction.setLoop(
        shouldLoop ? THREE.LoopRepeat : THREE.LoopOnce,
        shouldLoop ? Infinity : 1
    );
    nextAction.clampWhenFinished = !shouldLoop;

    nextAction.fadeIn(fadeDuration);
    nextAction.play();

    activeAnimation = nextAction;
    playCharacterAnimation.currentName = name;
    playCharacterAnimation.currentPriority = nextPriority;
}

// ======================================
// TEMPORARY TEST WORLD
// ======================================

function createTestWorld() {
    const groundGeometry = new THREE.PlaneGeometry(
        80,
        80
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

    const distance = Math.hypot(dx, dy);

    if (distance > maxDistance) {
        const scale = maxDistance / distance;

        dx *= scale;
        dy *= scale;
    }

    joystickKnob.style.left =
        `calc(50% + ${dx}px)`;

    joystickKnob.style.top =
        `calc(50% + ${dy}px)`;

    movement.x = dx / maxDistance;
    movement.y = dy / maxDistance;

    if (Math.abs(movement.x) < JOYSTICK_DEAD_ZONE) {
        movement.x = 0;
    }

    if (Math.abs(movement.y) < JOYSTICK_DEAD_ZONE) {
        movement.y = 0;
    }
}

function resetJoystick() {
    joystickPointerId = null;

    movement.x = 0;
    movement.y = 0;

    if (joystickKnob) {
        joystickKnob.style.left = "50%";
        joystickKnob.style.top = "50%";
    }
}

function setupJoystick() {
    if (!joystick || !joystickKnob) return;

    joystick.addEventListener("pointerdown", (event) => {
        if (joystickPointerId !== null) return;

        event.preventDefault();

        joystickPointerId = event.pointerId;

        joystick.setPointerCapture(event.pointerId);

        updateJoystick(event);
    });

    joystick.addEventListener("pointermove", (event) => {
        if (event.pointerId !== joystickPointerId) return;

        event.preventDefault();

        updateJoystick(event);
    });

    joystick.addEventListener("pointerup", (event) => {
        if (event.pointerId !== joystickPointerId) return;

        resetJoystick();
    });

    joystick.addEventListener("pointercancel", (event) => {
        if (event.pointerId !== joystickPointerId) return;

        resetJoystick();
    });

    joystick.addEventListener("lostpointercapture", () => {
        if (joystickPointerId !== null) {
            resetJoystick();
        }
    });
}

// ======================================
// CAMERA DRAG CONTROLS
// ======================================

function setupCameraControls() {
    if (!cameraTouchArea) return;

    cameraTouchArea.addEventListener("pointerdown", (event) => {
        if (cameraPointerId !== null) return;

        event.preventDefault();

        cameraPointerId = event.pointerId;

        cameraTouchArea.setPointerCapture(event.pointerId);
    });

    cameraTouchArea.addEventListener("pointermove", (event) => {
        if (event.pointerId !== cameraPointerId) return;

        event.preventDefault();

        cameraYaw -= event.movementX * CAMERA_SENSITIVITY;

        cameraPitch += event.movementY * CAMERA_SENSITIVITY;

        cameraPitch = THREE.MathUtils.clamp(
            cameraPitch,
            CAMERA_MIN_PITCH,
            CAMERA_MAX_PITCH
        );
    });

    cameraTouchArea.addEventListener("pointerup", (event) => {
        if (event.pointerId !== cameraPointerId) return;

        cameraPointerId = null;
    });

    cameraTouchArea.addEventListener("pointercancel", (event) => {
        if (event.pointerId !== cameraPointerId) return;

        cameraPointerId = null;
    });

    cameraTouchArea.addEventListener("lostpointercapture", () => {
        cameraPointerId = null;
    });
}

// ======================================
// ACTION BUTTON
// ======================================

function setActionPressed(pressed) {
    actionPressed = pressed;

    if (actionButton) {
        actionButton.classList.toggle(
            "pressed",
            pressed
        );
    }
}

function setupActionButton() {
    if (!actionButton) return;

    actionButton.addEventListener("pointerdown", (event) => {
        if (actionPointerId !== null) return;

        event.preventDefault();

        actionPointerId = event.pointerId;

        actionButton.setPointerCapture(event.pointerId);

        setActionPressed(true);
    });

    actionButton.addEventListener("pointerup", (event) => {
        if (event.pointerId !== actionPointerId) return;

        actionPointerId = null;

        setActionPressed(false);
    });

    actionButton.addEventListener("pointercancel", (event) => {
        if (event.pointerId !== actionPointerId) return;

        actionPointerId = null;

        setActionPressed(false);
    });

    actionButton.addEventListener("lostpointercapture", () => {
        actionPointerId = null;

        setActionPressed(false);
    });
}
// ======================================
// SPRINT BUTTON
// ======================================

function setSprintPressed(pressed) {
    sprintPressed = pressed;

    if (sprintButton) {
        sprintButton.classList.toggle(
            "pressed",
            pressed
        );
    }
}

function setupSprintButton() {
    if (!sprintButton) return;

    sprintButton.addEventListener("pointerdown", (event) => {
        if (sprintPointerId !== null) return;

        event.preventDefault();

        sprintPointerId = event.pointerId;

        sprintButton.setPointerCapture(event.pointerId);

        setSprintPressed(true);
    });

    sprintButton.addEventListener("pointerup", (event) => {
        if (event.pointerId !== sprintPointerId) return;

        sprintPointerId = null;
        setSprintPressed(false);
    });

    sprintButton.addEventListener("pointercancel", (event) => {
        if (event.pointerId !== sprintPointerId) return;

        sprintPointerId = null;
        setSprintPressed(false);
    });

    sprintButton.addEventListener("lostpointercapture", () => {
        sprintPointerId = null;
        setSprintPressed(false);
    });
}

// ======================================
// THIRD-PERSON CAMERA FOLLOW
// ======================================

function updateCamera(deltaTime) {
    if (!camera || !playerCharacter) return;

    const target = playerCharacter.position.clone();

    target.y += 0.45;

    const horizontalDistance =
        CAMERA_DISTANCE * Math.cos(cameraPitch);

    const desiredPosition = new THREE.Vector3(
        target.x + Math.sin(cameraYaw) * horizontalDistance,
        target.y + Math.sin(cameraPitch) * CAMERA_DISTANCE,
        target.z + Math.cos(cameraYaw) * horizontalDistance
    );

    const smoothing = 1 - Math.exp(-8 * deltaTime);

    camera.position.lerp(
        desiredPosition,
        smoothing
    );

    camera.lookAt(target);
}

// ======================================
// CAMERA-RELATIVE MOVEMENT
// ======================================
function updateMovement(deltaTime) {
    
    if (!playerCharacter) return;

    const forwardInput = -movement.y;
    const rightInput = movement.x;

    const moveX =
    Math.cos(cameraYaw) * rightInput -
    Math.sin(cameraYaw) * forwardInput;

const moveZ =
    -Math.sin(cameraYaw) * rightInput -
    Math.cos(cameraYaw) * forwardInput;

    const length = Math.hypot(moveX, moveZ);

    const normaliser = length > 1 ? 1 / length : 1;

    playerCharacter.position.x +=
        moveX * normaliser * MOVEMENT_SPEED * deltaTime;

    playerCharacter.position.z +=
        moveZ * normaliser * MOVEMENT_SPEED * deltaTime;
    const animationName =
    length > 0.1 ? "walk" : "idle";

playCharacterAnimation(animationName);
    if (length > 0.1) {
        playerCharacter.rotation.y = Math.atan2(
            moveX,
            moveZ
        );
    }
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

    updateMovement(deltaTime);
        if (animationMixer) {
        animationMixer.update(deltaTime);
        }
    updateCamera(deltaTime);

    renderer.render(scene, camera);
}

// ======================================
// RESIZE
// ======================================

function handleResize() {
    if (!camera || !renderer) return;

    camera.aspect =
        window.innerWidth / window.innerHeight;

    camera.updateProjectionMatrix();

    renderer.setSize(
        window.innerWidth,
        window.innerHeight
    );

    updateOrientation();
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

        setupOrientation();
        setupJoystick();
        setupCameraControls();
        setupActionButton();
        loadPlayerCharacter();
        setupSprintButton();
        updateLoadingProgress(100);

        updateCamera(1 / 60);

        animate();

        if (loadingScreen) {
            loadingScreen.style.display = "none";
        }

        window.addEventListener("resize", handleResize);

        console.log("LifeVerse engine initialised.");
        console.log("Landscape orientation handler initialised.");
        console.log("Joystick input initialised.");
        console.log("Camera drag input initialised.");
        console.log("ACTION input initialised.");

    } catch (error) {
        console.error(
            "LifeVerse initialisation failed:",
            error
        );

        if (loadingScreen) {
            loadingScreen.innerHTML =
                "<h2>LifeVerse could not start</h2><p>Check the browser console for errors.</p>";
        }
    }
}

startGame();
