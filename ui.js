let editor; // グローバルスコープで宣言

document.addEventListener('DOMContentLoaded', () => {
    const codeEditor = document.getElementById('code-editor');

    // 2. Initial Code
    const initialCode = `
return {
    init: async (api) => {
        // 'math'モジュールをインポートします
        const math = api.import('math');

        // プレイヤーを画面中央下に作ります
        const x = api.util.get_canvas_width() / 2;
        const y = api.util.get_canvas_height() - 50;
        api.obj.create('player', 'player_img', x, y, 32);

        // 背景色をセット
        api.draw.set_bg_color('#2c3e50');

        // 敵をスポーンさせる関数を定義します
        api.function.add('spawn_enemy', () => {
            const spawn_x = math.random(0, api.util.get_canvas_width());
            const enemy_name = 'enemy_' + Date.now(); // ユニークな名前
            api.obj.create(enemy_name, 'player_img', spawn_x, -32, 32);
        });

        // 1秒ごとに敵をスポーンするループを開始します
        while(true) {
            api.function.call('spawn_enemy');
            await api.util.wait(1); // 1秒待つ
        }
    },
    update: (api) => {
        // プレイヤーをマウスに追従させます
        const player_y = api.obj.get_y('player');
        api.obj.set_pos('player', api.input.get_mouse_x() - 16, player_y);

        // すべての敵を下に動かします
        for (const name in api.obj.get_all()) {
            if (name.startsWith('enemy')) {
                api.obj.move(name, 0, 2); // 少しゆっくりに

                // プレイヤーと敵がぶつかったかチェック
                if (api.obj.is_colliding('player', name)) {
                    api.obj.hide(name); // 敵を隠す
                    api.variable.set('score', (api.variable.get('score') || 0) + 1);
                    api.sound.beep(600, 100, 'sine'); // 衝突時にビープ音を鳴らす
                }
            }
        }
        let click = api.input.is_mouse_down(); // ← ここで定義
        if (click) {
            api.sound.beep(440, 200, 'sine');
        }
    },
    draw: (api) => {
        // 全てのオブジェクトを描画します
        for (const name in api.obj.get_all()) {
            api.draw.obj(name);
        }

        // スコアを表示
        const score = api.variable.get('score') || 0;
        api.draw.text('Score: ' + score, 10, 30, 20, 'white');
    }
};
`;

    codeEditor.value = initialCode; // textareaのvalueに直接設定

    // Initialize CodeMirror
    editor = CodeMirror.fromTextArea(codeEditor, {
        lineNumbers: true,
        mode: 'javascript'
    });

    const referenceContent = document.getElementById('reference-content');
    const textureList = document.getElementById('texture-list');
    const codeContainer = document.getElementById('code-container');
    const texturesContainer = document.getElementById('textures-container'); // Define texturesContainer

    // 1. Create and add a Run button
    const runButton = document.createElement('button');
    runButton.textContent = 'Run';
    runButton.style.position = 'absolute';
    runButton.style.top = '15px';
    runButton.style.right = '15px';
    codeContainer.style.position = 'relative'; // Needed for absolute positioning of the button
    codeContainer.appendChild(runButton);

    // 3. Run game on button click
    runButton.addEventListener('click', () => {
        runGame(editor.getValue());
        ensureDefaultTextures();
        updateTextureList();
        // Resume audio context on user interaction
        if (window.gameAPI.audioContext && window.gameAPI.audioContext.state === 'suspended') {
            window.gameAPI.audioContext.resume();
        }
    });

    // 4. Reference Content
    const referenceHTML = `
        <h3>ゲームの基本構造</h3>
        <p>ゲームは3つの部分から作られます。</p>
        <ul>
            <li><strong>init</strong>: ゲーム開始時に一度だけ呼ばれます。キャラクター作成や変数の初期化に使います。<code>async</code> を使って時間のかかる処理もできます。</li>
            <li><strong>update</strong>: 1秒間に何度も呼ばれます。キャラクターを動かしたり、当たり判定をチェックしたり、ロジックの部分を書きます。<code>async</code> を使って時間待ちもできます。</li>
            <li><strong>draw</strong>: <code>update</code>のすぐ後に呼ばれます。キャラクターやスコアなど、画面に描画する処理を書きます。</li>
        </ul>

        <h3>APIリファレンス (v3)</h3>

        <h4><code class='code-inline'>api.import(名前)</code></h4>
        <p>便利な機能のモジュールを読み込みます。</p>
        <ul>
            <li>例: <code>const math = api.import('math');</code></li>
            <li><strong>math</strong>: <code>.random(最小, 最大)</code>, <code>.distance(x1, y1, x2, y2)</code> など</li>
        </ul>

        <h4><code class='code-inline'>api.function</code></h4>
        <ul>
            <li><strong>.add(名前, 関数)</strong>: 自分で作った関数を登録します。</li>
            <li><strong>.call(名前, ...引数)</strong>: 登録した関数を呼び出します。</li>
        </ul>

        <h4><code class='code-inline'>obj</code> モノの管理</h4>
        <ul>
            <li><strong>.create(名前, テクスチャ, x, y, サイズ)</strong>: モノを作ります。</li>
            <li><strong>.move(名前, x, y)</strong>: モノを動かします。</li>
            <li><strong>.set_pos(名前, x, y)</strong>: モノを特定の場所に移動します。</li>
            <li><strong>.get_x(名前)</strong> / <strong>.get_y(名前)</strong>: モノのX/Y座標を取得します。</li>
            <li><strong>.is_colliding(名前1, 名前2)</strong>: 2つのモノがぶつかっているか調べます。</li>
            <li><strong>.hide(名前)</strong> / <strong>.show(名前)</strong>: モノを隠したり表示したりします。</li>
            <li><strong>.get_all()</strong>: 全てのモノのリストを取得します。</li>
        </ul>

        <h4><code class='code-inline'>draw</code> 描画</h4>
        <ul>
            <li><strong>.obj(名前)</strong>: 作ったモノを描きます。</li>
            <li><strong>.texture(テクスチャ, x, y, サイズ)</strong>: テクスチャ(画像)を描きます。</li>
            <li><strong>.rect(x, y, 横幅, 高さ, 色)</strong>: 四角形を描きます。</li>
            <li><strong>.text(テキスト, x, y, サイズ, 色)</strong>: 文字を描きます。</li>
            <li><strong>.set_bg_color(色)</strong>: 背景の色を変えます。</li>
        </ul>

        <h4><code class='code-inline'>input</code> 入力</h4>
        <ul>
            <li><strong>.key_press(キー)</strong>: キーが押されているか調べます。(例: 'ArrowUp')</li>
            <li><strong>.is_mouse_down()</strong>: マウスがクリックされているか調べます。</li>
            <li><strong>.get_mouse_x()</strong> / <strong>.get_mouse_y()</strong>: マウスのX/Y座標を取得します。</li>
        </ul>

        <h4><code class='code-inline'>variable</code> 変数</h4>
        <ul>
            <li><strong>.set(名前, 値)</strong>: 変数に値を保存します。(例: スコア)</li>
            <li><strong>.get(名前)</strong>: 保存した変数の値を取得します。</li>
        </ul>

        <h4><code class='code-inline'>sound</code> サウンド</h4>
        <ul>
            <li><strong>.beep(周波数, 再生時間, タイプ)</strong>: 指定した周波数、再生時間、タイプでビープ音を鳴らします。</li>
            <li>例: <code>api.sound.beep(440, 200, 'sine');</code> (440Hzのサイン波を200ミリ秒鳴らす)</li>
        </ul>

        <h4><code class='code-inline'>util</code> その他</h4>
        <ul>
            <li><strong>.wait(秒)</strong>: 指定した秒数だけ処理を待ちます。<code>await</code> と一緒に使います。</li>
            <li><strong>.get_canvas_width()</strong> / <strong>.get_canvas_height()</strong>: 画面の幅と高さを取得します。</li>
        </ul>
    `;

    referenceContent.innerHTML = referenceHTML.replace(/API/gi, '<span class="highlight-api">API</span>');

    // 5. Texture List
    textureList.innerHTML = '<ul></ul>';

    // Drag and Drop functionality for textures
    texturesContainer.addEventListener('dragover', (e) => {
        e.preventDefault(); // Prevent default to allow drop
        texturesContainer.style.backgroundColor = '#e0e0e0'; // Visual feedback
    });

    texturesContainer.addEventListener('dragleave', () => {
        texturesContainer.style.backgroundColor = '#ffffff'; // Reset visual feedback
    });

    texturesContainer.addEventListener('drop', (e) => {
        e.preventDefault();
        texturesContainer.style.backgroundColor = '#ffffff'; // Reset visual feedback

        const files = e.dataTransfer.files;
        for (let i = 0; i < files.length; i++) {
            const file = files[i];
            if (file.type.startsWith('image/')) {
                const reader = new FileReader();
                reader.onload = (event) => {
                    const imageUrl = event.target.result;
                    const newTexture = {
                        name: file.name.split('.')[0], // Use filename as texture name
                        image: imageUrl
                    };

                    const currentGameState = window.gameAPI.getGameState();
                    if (!currentGameState.textures) {
                        currentGameState.textures = [];
                    }
                    currentGameState.textures.push(newTexture);
                    window.gameAPI.setGameState(currentGameState);

                    updateTextureList(); // Update the UI after adding a texture
                };
                reader.readAsDataURL(file);
            }
        }
    });

    function updateTextureList() {
        textureList.querySelector('ul').innerHTML = ''; // Clear existing list
        const currentGameState = window.gameAPI.getGameState(); // Access the current game state
        if (currentGameState.textures) {
            currentGameState.textures.forEach(texture => {
                const li = document.createElement('li');
                li.textContent = texture.name;
                textureList.querySelector('ul').appendChild(li);
            });
        }
    }

    const modal = document.getElementById('add-texture-modal');
    const addTextureBtn = document.getElementById('add-texture-btn');
    const cancelTextureBtn = document.getElementById('cancel-texture-btn');
    const saveTextureBtn = document.getElementById('save-texture-btn');
    const textureNameInput = document.getElementById('texture-name');
    const textureImageInput = document.getElementById('texture-image');

    addTextureBtn.addEventListener('click', () => {
        modal.style.display = 'block';
    });

    cancelTextureBtn.addEventListener('click', () => {
        modal.style.display = 'none';
    });

    saveTextureBtn.addEventListener('click', () => {
        const name = textureNameInput.value;
        const file = textureImageInput.files[0];

        if (name && file) {
            const reader = new FileReader();
            reader.onload = (e) => {
                const imageUrl = e.target.result;
                const newTexture = {
                    name: name,
                    image: imageUrl
                };

                const currentGameState = window.gameAPI.getGameState();
                if (!currentGameState.textures) {
                    currentGameState.textures = [];
                }
                currentGameState.textures.push(newTexture);
                window.gameAPI.setGameState(currentGameState);

                updateTextureList(); // Update the UI after adding a texture

                modal.style.display = 'none';
                textureNameInput.value = '';
                textureImageInput.value = '';
            };
            reader.readAsDataURL(file);
        }
    });

    function ensureDefaultTextures() {
        const currentGameState = window.gameAPI.getGameState();
        if (!currentGameState.textures) {
            currentGameState.textures = [];
        }
        // Ensure player_img exists
        if (!currentGameState.textures.find(s => s.name === 'player_img')) {
            currentGameState.textures.push({
                name: 'player_img',
                image: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQYV2P4z8DwHwAFAAH/DG+QcwAAAABJRU5ErkJggg==' // 1x1 red square
            });
        }
        window.gameAPI.setGameState(currentGameState);
    }

    // 6. Initial Run
    runGame(editor.getValue());
    console.log("CodeMirror editor content after init:", editor.getValue());
    ensureDefaultTextures();

    // Add resize event listener
    window.addEventListener('resize', () => {
        window.gameAPI.resizeCanvas();
    });
});