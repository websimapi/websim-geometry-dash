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
    let playerHeight = GROUND_HEIGHT; // Track player's current height
    let isFalling = false;
    const GRAVITY = 5; // Gravity strength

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
        if (!isJumping && !isGameOver && !isFalling) {
            isJumping = true;
            player.classList.add('jump');
            playSound(jumpSound);
            
            setTimeout(() => {
                player.classList.remove('jump');
                isJumping = false;
                // Check if player is still in the air after jump animation
                checkPlayerSurface();
            }, 500);
        }
    }
    
    // Check if player is on a surface (ground or platform)
    function checkPlayerSurface() {
        if (isJumping || isGameOver) return;
        
        const playerRect = player.getBoundingClientRect();
        const gameAreaRect = gameArea.getBoundingClientRect();
        
        // Check if player is on ground
        if (parseInt(player.style.bottom || 0) <= GROUND_HEIGHT) {
            player.style.bottom = `${GROUND_HEIGHT}px`;
            playerHeight = GROUND_HEIGHT;
            isFalling = false;
            return;
        }
        
        // Check if player is on any platform
        let onPlatform = false;
        
        for (const platform of platforms) {
            const platformRect = platform.element.getBoundingClientRect();
            
            // Check if player is directly above platform with small tolerance
            if (playerRect.left < platformRect.right - 5 &&
                playerRect.right > platformRect.left + 5 &&
                Math.abs((playerRect.bottom) - platformRect.top) < 15) {
                
                const newBottom = platform.height;
                player.style.bottom = `${newBottom}px`;
                playerHeight = newBottom;
                onPlatform = true;
                isFalling = false;
                break;
            }
        }
        
        // Start falling if not on any platform
        if (!onPlatform && !isJumping) {
            isFalling = true;
        }
    }
    
    // Apply gravity
    function applyGravity() {
        if (!isFalling || isJumping || isGameOver) return;
        
        playerHeight -= GRAVITY;
        
        // Don't fall below ground
        if (playerHeight < GROUND_HEIGHT) {
            playerHeight = GROUND_HEIGHT;
            isFalling = false;
        }
        
        player.style.bottom = `${playerHeight}px`;
        
        // Check if player landed on a platform while falling
        checkPlayerSurface();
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
        
        const patternType = Math.floor(Math.random() * 5); 
        const startX = gameArea.offsetWidth;
        
        switch (patternType) {
            case 0: 
                createSinglePlatform(startX, 1);
                break;
            case 1: 
                const rowLength = Math.floor(Math.random() * 4) + 2; 
                const rowHeight = Math.floor(Math.random() * 2) + 1; 
                for (let i = 0; i < rowLength; i++) {
                    createSinglePlatform(startX + (i * 40), rowHeight); 
                }
                break;
            case 2: 
                const stepsUp = Math.floor(Math.random() * 2) + 2; 
                for (let i = 0; i < stepsUp; i++) {
                    createSinglePlatform(startX + (i * 50), i + 1);
                }
                break;
            case 3: 
                const stepsDown = Math.floor(Math.random() * 2) + 2; 
                for (let i = 0; i < stepsDown; i++) {
                    createSinglePlatform(startX + (i * 50), stepsDown - i);
                }
                break;
            case 4:
                const blockCount = Math.floor(Math.random() * 3) + 3; 
                const gaps = [0]; 
                
                for (let i = 1; i < blockCount; i++) {
                    const randomGap = Math.random() < 0.3 ? Math.floor(Math.random() * 30) + 20 : 0;
                    gaps.push(gaps[i-1] + 40 + randomGap); 
                }
                
                const height = Math.floor(Math.random() * 3) + 1;
                for (let i = 0; i < blockCount; i++) {
                    createSinglePlatform(startX + gaps[i], height);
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
        
        const height = GROUND_HEIGHT + ((heightLevel - 1) * 40); 
        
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
        
        // After moving platforms, check if player needs to fall
        checkPlayerSurface();
    }
    
    // Generate level elements (obstacles and platforms)
    function generateLevelElements() {
        if (isGameOver) return;
        
        if (!initialElementsCreated) {
            createInitialElements();
            initialElementsCreated = true;
            return;
        }
        
        // Calculate minimum gap based on game speed and score
        const minGap = Math.max(100, 200 - (score / 50) * 20); // Gap decreases as score increases
        
        // Find the rightmost element position
        let currentRightmostPosition = 0;
        
        if (obstacles.length > 0) {
            const maxObstaclePosition = Math.max(...obstacles.map(o => o.position));
            currentRightmostPosition = Math.max(currentRightmostPosition, maxObstaclePosition);
        }
        
        if (platforms.length > 0) {
            const maxPlatformPosition = Math.max(...platforms.map(p => p.position));
            currentRightmostPosition = Math.max(currentRightmostPosition, maxPlatformPosition);
        }
        
        // If there's enough space for a new element
        if (gameArea.offsetWidth - currentRightmostPosition > minGap) {
            // Adjust probability based on score (harder with higher score)
            const obstacleProb = Math.min(0.7, 0.4 + (score / 100) * 0.3);
            const platformProb = Math.min(0.8, 0.5 + (score / 200) * 0.3);
            
            const rand = Math.random();
            
            if (lastElementType === 'obstacle' && rand < platformProb) { 
                createPlatformPattern();
            }
            else if (lastElementType === 'platform' && rand < obstacleProb) { 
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
        // Add a few initial elements with safe spacing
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
        
        const platformStartX = gameArea.offsetWidth + 400;
        createSinglePlatform(platformStartX, 1);
        
        // Ensure initial elements are tracked correctly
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
            const playerRectHeight = playerRect.height; 
            
            const platformX = platformRect.left - minX;
            const platformY = platformRect.top - minY;
            const platformWidth = platformRect.width;
            const platformHeight = platformRect.height;
            
            collisionCtx.globalCompositeOperation = 'source-over';
            collisionCtx.drawImage(playerImg, playerX, playerY, playerWidth, playerRectHeight);
            
            const playerData = collisionCtx.getImageData(0, 0, collisionCanvas.width, collisionCanvas.height);
            
            collisionCtx.clearRect(0, 0, collisionCanvas.width, collisionCanvas.height);
            
            collisionCtx.drawImage(platformImg, platformX, platformY, platformWidth, platformHeight);
            
            const platformData = collisionCtx.getImageData(0, 0, collisionCanvas.width, collisionCanvas.height);
            
            if (hasPixelOverlap(playerData.data, platformData.data)) {
                const playerBottomY = playerRect.bottom;
                const playerCenterY = playerRect.top + playerRect.height / 2;
                const platformTop = platformRect.top;
                
                const isGeometricLanding =
                    (playerBottomY <= platformTop + 20) && 
                    (playerCenterY < platformTop + 10);
                    
                if (isGeometricLanding) {
                    const gameAreaRect = gameArea.getBoundingClientRect();
                    const platformTopRelativeToGameArea = platformTop - gameAreaRect.top;
                    const newBottom = gameAreaRect.height - platformTopRelativeToGameArea;
                    
                    player.style.bottom = `${newBottom}px`;
                    playerHeight = newBottom; 
                    isFalling = false;
                    
                    if (player.classList.contains('jump')) {
                        player.classList.remove('jump');
                    }
                    if (isJumping) {
                        isJumping = false;
                    }
                } 
                else {
                    const significantHorizontalOverlap = 
                        (playerRect.right > platformRect.left + 10) && 
                        (playerRect.left < platformRect.right - 10);
                        
                    if (significantHorizontalOverlap) {
                        gameOver();
                    }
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
            gameSpeed += 0.3;
        }
        
        if (score % 30 === 0 && score <= 150) {
            clearInterval(levelGenerationInterval);
            const newInterval = Math.max(100, 300 - (score / 30) * 40);
            levelGenerationInterval = setInterval(generateLevelElements, newInterval);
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
        
        if (levelGenerationInterval) clearInterval(levelGenerationInterval);
        if (scoreInterval) clearInterval(scoreInterval);
        
        levelGenerationInterval = setInterval(generateLevelElements, 200);
        
        const elementCheckInterval = setInterval(() => {
            const shouldGenerate = obstacles.length === 0 && platforms.length === 0;
            if (shouldGenerate) {
                generateLevelElements();
            }
        }, 100);
        
        scoreInterval = setInterval(updateScore, 100);
        
        function gameLoop() {
            if (!isGameOver) {
                moveObstacles();
                movePlatforms();
                applyGravity(); // Apply gravity in each frame
                requestAnimationFrame(gameLoop);
            } else {
                clearInterval(elementCheckInterval);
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
        playerHeight = GROUND_HEIGHT;
        isFalling = false;
        player.style.bottom = `${GROUND_HEIGHT}px`;
        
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