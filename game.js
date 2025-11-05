const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');

const resizeGameCanvas = () => {
    canvas.width = canvas.offsetWidth;
    canvas.height = canvas.offsetHeight;
};


let gameState = {};

let update = () => {};
let draw = () => {};

async function gameLoop() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    await update();
    draw();
    requestAnimationFrame(gameLoop);
}

const imageCache = {};
const audioContext = new (window.AudioContext || window.webkitAudioContext)();

// Expose game API globally for UI to access
window.gameAPI = {
    getGameState: () => gameState,
    setGameState: (newState) => { gameState = newState; },
    getTextures: () => gameState.textures || [],
    resizeCanvas: resizeGameCanvas,
    audioContext: audioContext
};

let mouseState = { x: 0, y: 0, isDown: false };

function runGame(code) {
    console.log("Code received by runGame:", code);
    try {
        // Initialize gameState only if it hasn't been initialized before
        if (typeof gameState.objects === 'undefined') gameState.objects = {};
        if (typeof gameState.variables === 'undefined') gameState.variables = {};
        if (typeof gameState.functions === 'undefined') gameState.functions = {};
        if (typeof gameState.config === 'undefined') {
            gameState.config = { background_color: '#000000' };
        }

        const moduleRegistry = {
            math: {
                random: (min, max) => Math.random() * (max - min) + min,
                distance: (x1, y1, x2, y2) => Math.sqrt(Math.pow(x2 - x1, 2) + Math.pow(y2 - y1, 2)),
            }
        };

        const internalDrawImage = (textureIdentifier, x, y, width, height) => {
            let imageUrlToDraw = textureIdentifier;
            const texture = window.gameAPI.getTextures().find(t => t.name === textureIdentifier);
            if (texture) imageUrlToDraw = texture.image;
            if (!imageUrlToDraw) { ctx.fillStyle = 'red'; ctx.fillRect(x, y, width, height); return; }
            if (!imageCache[imageUrlToDraw]) {
                const img = new Image();
                img.onload = () => requestAnimationFrame(gameLoop);
                img.onerror = () => { console.error("Failed to load image:", imageUrlToDraw); img.isBroken = true; requestAnimationFrame(gameLoop); };
                img.src = imageUrlToDraw;
                imageCache[imageUrlToDraw] = img;
            }
            const img = imageCache[imageUrlToDraw];
            if (img.complete && img.naturalWidth > 0 && !img.isBroken) {
                ctx.drawImage(img, x, y, width, height);
            } else if (img.isBroken) {
                ctx.fillStyle = 'red'; ctx.fillRect(x, y, width, height);
            }
        };

        const api = {
            import: (name) => {
                if (moduleRegistry[name]) return moduleRegistry[name];
                console.error(`Module "${name}" not found.`);
                return null;
            },
            function: {
                add: (name, func) => {
                    if (typeof func === 'function') gameState.functions[name] = func;
                    else console.error('function.add: Provided value is not a function.');
                },
                call: (name, ...args) => {
                    if (gameState.functions[name]) return gameState.functions[name](...args);
                    console.error(`Function "${name}" not found.`);
                }
            },
            obj: {
                create: (name, texture, x, y, size) => {
                    if (!name) { console.error("obj.create: Please provide a name for the object."); return; }
                    gameState.objects[name] = { texture, x, y, size, visible: true };
                },
                move: (name, x, y) => {
                    if (gameState.objects[name]) { gameState.objects[name].x += x; gameState.objects[name].y += y; } else { console.error(`obj.move: Object "${name}" not found.`); }
                },
                set_pos: (name, x, y) => {
                    if (gameState.objects[name]) { gameState.objects[name].x = x; gameState.objects[name].y = y; } else { console.error(`obj.set_pos: Object "${name}" not found.`); }
                },
                get_x: (name) => gameState.objects[name] ? gameState.objects[name].x : 0,
                get_y: (name) => gameState.objects[name] ? gameState.objects[name].y : 0,
                is_colliding: (name1, name2) => {
                    const obj1 = gameState.objects[name1]; const obj2 = gameState.objects[name2];
                    if (!obj1 || !obj2 || !obj1.visible || !obj2.visible) return false;
                    return (obj1.x < obj2.x + obj2.size && obj1.x + obj1.size > obj2.x && obj1.y < obj2.y + obj2.size && obj1.y + obj1.size > obj2.y);
                },
                hide: (name) => { if(gameState.objects[name]) gameState.objects[name].visible = false; },
                show: (name) => { if(gameState.objects[name]) gameState.objects[name].visible = true; },
                get_all: () => gameState.objects
            },
            draw: {
                obj: (name) => { const obj = gameState.objects[name]; if (obj && obj.visible) internalDrawImage(obj.texture, obj.x, obj.y, obj.size, obj.size); },
                texture: (texture, x, y, size) => internalDrawImage(texture, x, y, size, size),
                rect: (x, y, width, height, color) => { ctx.fillStyle = color; ctx.fillRect(x, y, width, height); },
                text: (text, x, y, size, color) => { ctx.font = `${size}px sans-serif`; ctx.fillStyle = color; ctx.fillText(text, x, y); },
                set_bg_color: (color) => { gameState.config.background_color = color; },
            },
            input: {
                key_press: (key) => keys[key],
                is_mouse_down: () => mouseState.isDown,
                get_mouse_x: () => mouseState.x,
                get_mouse_y: () => mouseState.y,
            },
            variable: {
                set: (name, value) => { gameState.variables[name] = value; },
                get: (name) => gameState.variables[name],
            },
            sound: {
                beep: (frequency = 440, duration = 100, type = 'sine') => {
                    if (!audioContext) return;
                    const oscillator = audioContext.createOscillator();
                    const gainNode = audioContext.createGain();
                    oscillator.connect(gainNode);
                    gainNode.connect(audioContext.destination);
                    oscillator.type = type;
                    oscillator.frequency.value = frequency;
                    gainNode.gain.setValueAtTime(0.5, audioContext.currentTime);
                    gainNode.gain.exponentialRampToValueAtTime(0.00001, audioContext.currentTime + duration / 1000);
                    oscillator.start(audioContext.currentTime);
                    oscillator.stop(audioContext.currentTime + duration / 1000);
                }
            },
            util: {
                wait: (seconds) => new Promise(resolve => setTimeout(resolve, seconds * 1000)),
                get_canvas_width: () => canvas.width,
                get_canvas_height: () => canvas.height,
            }
        };

        const userFunction = new Function('api', code);
        const userCode = userFunction(api);

        if (typeof userCode.init === 'function') {
            userCode.init(api);
        }
        if (typeof userCode.update === 'function') {
            update = async () => await userCode.update(api);
        }
        if (typeof userCode.draw === 'function') {
            draw = () => {
                ctx.fillStyle = gameState.config.background_color;
                ctx.fillRect(0, 0, canvas.width, canvas.height);
                userCode.draw(api);
            };
        }

    } catch (e) {
        console.error("Error running game code:", e);
    }
}

// Keyboard input handling
const keys = {};
document.addEventListener('keydown', (e) => { keys[e.key] = true; });
document.addEventListener('keyup', (e) => { keys[e.key] = false; });

// Mouse input handling
canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    mouseState.x = e.clientX - rect.left;
    mouseState.y = e.clientY - rect.top;
});
canvas.addEventListener('mousedown', () => { mouseState.isDown = true; });
canvas.addEventListener('mouseup', () => { mouseState.isDown = false; });

// Start the game loop
requestAnimationFrame(gameLoop);
