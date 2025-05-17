document.addEventListener('DOMContentLoaded', () => {
    // Game elements
    const startScreen = document.getElementById('start-screen');
    const gameScreen = document.getElementById('game-screen');
    const gameOverScreen = document.getElementById('game-over-screen');
    const startButton = document.getElementById('start-button');
    const restartButton = document.getElementById('restart-button');
    const scoreDisplay = document.getElementById('score');
    const finalScoreDisplay = document.getElementById('final-score');
    const gameArea = document.getElementById('game-area');
    const player = document.getElementById('player');
    
    // Create collision detection canvas (hidden)
    const collisionCanvas = document.createElement('canvas');
    const collisionCtx = collisionCanvas.getContext('2d');
    collisionCanvas.style.display = 'none';
    document.body.appendChild(collisionCanvas);
    
    // Load images for collision detection
    const playerImg = new Image();
    playerImg.src = 'player_cube.png';
    const obstacleImg = new Image();
    obstacleImg.src = 'obstacle.png';
    const platformImg = new Image();
    platformImg.src = 'platform.png';
    
    // Game variables
    let isJumping = false;
    let isGameOver = false;
    let score = 0;
    let gameSpeed = 5;
    let obstacleInterval;
    let scoreInterval;
    let obstacles = [];
    let ground;
    let audioInitialized = false;
    let platforms = [];
    let levelGenerationInterval;
    let lastElementType = null; 
    let lastElementPosition = 0; 
    const GROUND_HEIGHT = 50; 
    let initialElementsCreated = false;

    // Audio elements - preload but don't play until user interaction
    const jumpSound = new Audio('jump.mp3');
    const crashSound = new Audio('crash.mp3');
    const startSound = new Audio('start.mp3');
    
    // Initialize audio after user interaction
    function initializeAudio() {
        if (!audioInitialized) {
            jumpSound.volume = 0; 
            jumpSound.play().then(() => {
                jumpSound.pause();
                jumpSound.volume = 1;
                audioInitialized = true;
            }).catch(error => {
                console.log("Audio still not available:", error);
            });
        }
    }
    
    // Create ground
    function createGround() {
        ground = document.createElement('div');
        ground.classList.add('ground');
        gameArea.appendChild(ground);
    }
    
    // Jump function
    function jump() {
        if (!isJumping && !isGameOver) {
            isJumping = true;
            player.classList.add('jump');
            playSound(jumpSound);
            
            setTimeout(() => {
                player.classList.remove('jump');
                isJumping = false;
            }, 500);
        }
    }
    
    // Create obstacle
    function createObstacle() {
        if (isGameOver) return;
        
        const obstacle = document.createElement('div');
        obstacle.classList.add('obstacle');
        
        const type = Math.random() > 0.5 ? 'spike' : 'block';
        obstacle.classList.add(type);
        
        obstacle.style.left = `${gameArea.offsetWidth}px`;
        obstacle.style.bottom = `${GROUND_HEIGHT}px`; 
        gameArea.appendChild(obstacle);
        
        obstacles.push({
            element: obstacle,
            type,
            position: gameArea.offsetWidth
        });
        
        lastElementType = 'obstacle';
        lastElementPosition = gameArea.offsetWidth;
    }
    
    // Create a platform pattern
    function createPlatformPattern() {
        if (isGameOver) return;
        
        const patternType = Math.floor(Math.random() * 4); 
        const startX = gameArea.offsetWidth;
        
        switch (patternType) {
            case 0: 
                createSinglePlatform(startX, 1);
                break;
            case 1: 
                const rowLength = Math.floor(Math.random() * 3) + 2; 
                const rowHeight = Math.floor(Math.random() * 2) + 1; 
                for (let i = 0; i < rowLength; i++) {
                    createSinglePlatform(startX + (i * 50), rowHeight);
                }
                break;
            case 2: 
                const stepsUp = Math.floor(Math.random() * 2) + 2; 
                for (let i = 0; i < stepsUp; i++) {
                    createSinglePlatform(startX + (i * 60), i + 1);
                }
                break;
            case 3: 
                const stepsDown = Math.floor(Math.random() * 2) + 2; 
                for (let i = 0; i < stepsDown; i++) {
                    createSinglePlatform(startX + (i * 60), stepsDown - i);
                }
                break;
        }
        
        lastElementType = 'platform';
        lastElementPosition = startX;
    }
    
    // Create a single platform block
    function createSinglePlatform(posX, heightLevel) {
        const platform = document.createElement('div');
        platform.classList.add('platform');
        
        const height = GROUND_HEIGHT + (heightLevel * 50);
        
        platform.style.left = `${posX}px`;
        platform.style.bottom = `${height}px`; 
        gameArea.appendChild(platform);
        
        platforms.push({
            element: platform,
            type: 'platform',
            height: height,
            position: posX
        });
    }
    
    // Move obstacles
    function moveObstacles() {
        obstacles.forEach((obstacle, index) => {
            const currentLeft = parseInt(obstacle.element.style.left);
            const newLeft = currentLeft - gameSpeed;
            obstacle.position = newLeft;
            
            if (newLeft < -50) {
                obstacle.element.remove();
                obstacles.splice(index, 1);
            } else {
                obstacle.element.style.left = `${newLeft}px`;
                checkCollision(obstacle);
            }
        });
    }
    
    // Move platforms
    function movePlatforms() {
        platforms.forEach((platform, index) => {
            const currentLeft = parseInt(platform.element.style.left);
            const newLeft = currentLeft - gameSpeed;
            platform.position = newLeft;
            
            if (newLeft < -50) {
                platform.element.remove();
                platforms.splice(index, 1);
            } else {
                platform.element.style.left = `${newLeft}px`;
                checkPlatformCollision(platform);
            }
        });
    }
    
    // Generate level elements (obstacles and platforms)
    function generateLevelElements() {
        if (isGameOver) return;
        
        // Create initial elements when game starts
        if (!initialElementsCreated) {
            createInitialElements();
            initialElementsCreated = true;
            return;
        }
        
        const minGap = 150; 
        // Find rightmost element's position
        let currentRightmostPosition = lastElementPosition;
        
        if (obstacles.length > 0) {
            const maxObstaclePosition = Math.max(...obstacles.map(o => o.position));
            currentRightmostPosition = Math.max(currentRightmostPosition, maxObstaclePosition);
        }
        
        if (platforms.length > 0) {
            const maxPlatformPosition = Math.max(...platforms.map(p => p.position));
            currentRightmostPosition = Math.max(currentRightmostPosition, maxPlatformPosition);
        }
        
        // Check if there's enough space for new element
        if (gameArea.offsetWidth - currentRightmostPosition > minGap) {
            const rand = Math.random();
            
            if (lastElementType === 'obstacle' && rand < 0.6) {
                createPlatformPattern();
            }
            else if (lastElementType === 'platform' && rand < 0.7) {
                createObstacle();
            }
            else if (rand < 0.5) {
                createObstacle();
            }
            else {
                createPlatformPattern();
            }
        }
    }

    // Create initial elements to start the level
    function createInitialElements() {
        // Add an obstacle at a fixed position to start
        const initialObstacle = document.createElement('div');
        initialObstacle.classList.add('obstacle', 'spike');
        initialObstacle.style.left = `${gameArea.offsetWidth + 200}px`;
        initialObstacle.style.bottom = `${GROUND_HEIGHT}px`;
        gameArea.appendChild(initialObstacle);
        
        obstacles.push({
            element: initialObstacle,
            type: 'spike',
            position: gameArea.offsetWidth + 200
        });
        
        // Add a platform at a further position
        const platformStartX = gameArea.offsetWidth + 400;
        createSinglePlatform(platformStartX, 1);
        
        lastElementPosition = platformStartX;
        lastElementType = 'platform';
    }
    
    // Check for pixel-perfect collision
    function checkCollision(obstacle) {
        const playerRect = player.getBoundingClientRect();
        const obstacleRect = obstacle.element.getBoundingClientRect();
        
        if (
            playerRect.left < obstacleRect.right &&
            playerRect.right > obstacleRect.left &&
            playerRect.top < obstacleRect.bottom &&
            playerRect.bottom > obstacleRect.top
        ) {
            const minX = Math.min(playerRect.left, obstacleRect.left);
            const minY = Math.min(playerRect.top, obstacleRect.top);
            const maxX = Math.max(playerRect.right, obstacleRect.right);
            const maxY = Math.max(playerRect.bottom, obstacleRect.bottom);
            
            collisionCanvas.width = maxX - minX;
            collisionCanvas.height = maxY - minY;
            
            collisionCtx.clearRect(0, 0, collisionCanvas.width, collisionCanvas.height);
            
            const playerX = playerRect.left - minX;
            const playerY = playerRect.top - minY;
            const playerWidth = playerRect.width;
            const playerHeight = playerRect.height;
            
            const obstacleX = obstacleRect.left - minX;
            const obstacleY = obstacleRect.top - minY;
            const obstacleWidth = obstacleRect.width;
            const obstacleHeight = obstacleRect.height;
            
            collisionCtx.globalCompositeOperation = 'source-over';
            collisionCtx.drawImage(playerImg, playerX, playerY, playerWidth, playerHeight);
            
            const playerData = collisionCtx.getImageData(0, 0, collisionCanvas.width, collisionCanvas.height);
            
            collisionCtx.clearRect(0, 0, collisionCanvas.width, collisionCanvas.height);
            
            collisionCtx.drawImage(obstacleImg, obstacleX, obstacleY, obstacleWidth, obstacleHeight);
            
            const obstacleData = collisionCtx.getImageData(0, 0, collisionCanvas.width, collisionCanvas.height);
            
            const pixelCollision = hasPixelOverlap(playerData.data, obstacleData.data);
            
            if (pixelCollision) {
                gameOver();
            }
        }
    }
    
    // Check for platform collision
    function checkPlatformCollision(platform) {
        const playerRect = player.getBoundingClientRect();
        const platformRect = platform.element.getBoundingClientRect();
        
        if (
            playerRect.left < platformRect.right &&
            playerRect.right > platformRect.left &&
            playerRect.top < platformRect.bottom &&
            playerRect.bottom > platformRect.top
        ) {
            const minX = Math.min(playerRect.left, platformRect.left);
            const minY = Math.min(playerRect.top, platformRect.top);
            const maxX = Math.max(playerRect.right, platformRect.right);
            const maxY = Math.max(playerRect.bottom, platformRect.bottom);
            
            collisionCanvas.width = maxX - minX;
            collisionCanvas.height = maxY - minY;
            
            collisionCtx.clearRect(0, 0, collisionCanvas.width, collisionCanvas.height);
            
            const playerX = playerRect.left - minX;
            const playerY = playerRect.top - minY;
            const playerWidth = playerRect.width;
            const playerHeight = playerRect.height;
            
            const platformX = platformRect.left - minX;
            const platformY = platformRect.top - minY;
            const platformWidth = platformRect.width;
            const platformHeight = platformRect.height;
            
            collisionCtx.globalCompositeOperation = 'source-over';
            collisionCtx.drawImage(playerImg, playerX, playerY, playerWidth, playerHeight);
            
            const playerData = collisionCtx.getImageData(0, 0, collisionCanvas.width, collisionCanvas.height);
            
            collisionCtx.clearRect(0, 0, collisionCanvas.width, collisionCanvas.height);
            
            collisionCtx.drawImage(platformImg, platformX, platformY, platformWidth, platformHeight);
            
            const platformData = collisionCtx.getImageData(0, 0, collisionCanvas.width, collisionCanvas.height);
            
            if (hasPixelOverlap(playerData.data, platformData.data)) {
                if (playerRect.bottom < platformRect.top + 15 && isJumping) {
                    player.style.bottom = `${platform.height}px`;
                    isJumping = false;
                    player.classList.remove('jump');
                } else {
                    gameOver();
                }
            }
        }
    }
    
    // Helper function to check for pixel overlap
    function hasPixelOverlap(playerData, obstacleData) {
        for (let i = 3; i < playerData.length; i += 4) {
            if (playerData[i] > 50 && obstacleData[i] > 50) {
                return true;
            }
        }
        return false;
    }
    
    // Update score
    function updateScore() {
        score++;
        scoreDisplay.textContent = score;
        
        if (score % 10 === 0) {
            gameSpeed += 0.5;
        }
    }
    
    // Game over
    function gameOver() {
        isGameOver = true;
        clearInterval(scoreInterval);
        clearInterval(levelGenerationInterval);
        
        playSound(crashSound);
        
        finalScoreDisplay.textContent = `Score: ${score}`;
        gameScreen.classList.add('hidden');
        gameOverScreen.classList.remove('hidden');
    }
    
    // Start game
    function startGame() {
        startScreen.classList.add('hidden');
        gameScreen.classList.remove('hidden');
        gameOverScreen.classList.add('hidden');
        
        initializeAudio(); 
        resetGame();
        createGround();
        
        // Clear any existing intervals first
        if (levelGenerationInterval) clearInterval(levelGenerationInterval);
        if (scoreInterval) clearInterval(scoreInterval);
        
        // Set new intervals
        levelGenerationInterval = setInterval(generateLevelElements, 300); // Faster generation rate
        scoreInterval = setInterval(updateScore, 100);
        
        function gameLoop() {
            if (!isGameOver) {
                moveObstacles();
                movePlatforms();
                requestAnimationFrame(gameLoop);
            }
        }
        
        gameLoop();
        playSound(startSound);
    }
    
    // Reset game
    function resetGame() {
        isGameOver = false;
        score = 0;
        gameSpeed = 5;
        obstacles.forEach(obstacle => obstacle.element.remove());
        obstacles = [];
        platforms.forEach(platform => platform.element.remove());
        platforms = [];
        scoreDisplay.textContent = score;
        lastElementType = null;
        lastElementPosition = 0;
        initialElementsCreated = false;
        
        if (ground) {
            ground.remove();
        }
    }
    
    // Play sound safely
    function playSound(sound) {
        if (audioInitialized) {
            const soundClone = sound.cloneNode();
            soundClone.play().catch(error => {
                console.log("Could not play sound:", error);
            });
        }
    }
    
    // Event Listeners
    startButton.addEventListener('click', startGame);
    restartButton.addEventListener('click', startGame);
    
    document.addEventListener('click', initializeAudio, { once: true });
    document.addEventListener('touchstart', initializeAudio, { once: true });
    document.addEventListener('keydown', initializeAudio, { once: true });
    
    document.addEventListener('click', jump);
    document.addEventListener('touchstart', jump);
    document.addEventListener('keydown', (e) => {
        if (e.code === 'Space') {
            jump();
        }
    });
});