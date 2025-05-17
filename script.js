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
    
    // Audio elements - preload but don't play until user interaction
    const jumpSound = new Audio('jump.mp3');
    const crashSound = new Audio('crash.mp3');
    const startSound = new Audio('start.mp3');
    
    // Initialize audio after user interaction
    function initializeAudio() {
        if (!audioInitialized) {
            // Create a user gesture to enable audio
            jumpSound.volume = 0; // silent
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
        
        // Random obstacle type
        const type = Math.random() > 0.5 ? 'spike' : 'block';
        obstacle.classList.add(type);
        
        obstacle.style.left = `${gameArea.offsetWidth}px`;
        gameArea.appendChild(obstacle);
        
        obstacles.push({
            element: obstacle,
            type
        });
    }
    
    // Move obstacles
    function moveObstacles() {
        obstacles.forEach((obstacle, index) => {
            const currentLeft = parseInt(obstacle.element.style.left);
            const newLeft = currentLeft - gameSpeed;
            
            if (newLeft < -50) {
                obstacle.element.remove();
                obstacles.splice(index, 1);
            } else {
                obstacle.element.style.left = `${newLeft}px`;
                checkCollision(obstacle);
            }
        });
    }
    
    // Check for pixel-perfect collision
    function checkCollision(obstacle) {
        const playerRect = player.getBoundingClientRect();
        const obstacleRect = obstacle.element.getBoundingClientRect();
        
        // First, do a quick bounding box check for performance
        if (
            playerRect.left < obstacleRect.right &&
            playerRect.right > obstacleRect.left &&
            playerRect.top < obstacleRect.bottom &&
            playerRect.bottom > obstacleRect.top
        ) {
            // If bounding boxes intersect, do pixel-perfect collision detection
            // Set canvas size to match the bounding area of both elements
            const minX = Math.min(playerRect.left, obstacleRect.left);
            const minY = Math.min(playerRect.top, obstacleRect.top);
            const maxX = Math.max(playerRect.right, obstacleRect.right);
            const maxY = Math.max(playerRect.bottom, obstacleRect.bottom);
            
            collisionCanvas.width = maxX - minX;
            collisionCanvas.height = maxY - minY;
            
            // Clear canvas
            collisionCtx.clearRect(0, 0, collisionCanvas.width, collisionCanvas.height);
            
            // Draw player on canvas with transparency
            const playerX = playerRect.left - minX;
            const playerY = playerRect.top - minY;
            const playerWidth = playerRect.width;
            const playerHeight = playerRect.height;
            
            // Draw obstacle on canvas with a different color
            const obstacleX = obstacleRect.left - minX;
            const obstacleY = obstacleRect.top - minY;
            const obstacleWidth = obstacleRect.width;
            const obstacleHeight = obstacleRect.height;
            
            // Draw player
            collisionCtx.globalCompositeOperation = 'source-over';
            collisionCtx.drawImage(playerImg, playerX, playerY, playerWidth, playerHeight);
            
            // Get player pixel data
            const playerData = collisionCtx.getImageData(0, 0, collisionCanvas.width, collisionCanvas.height);
            
            // Clear canvas again
            collisionCtx.clearRect(0, 0, collisionCanvas.width, collisionCanvas.height);
            
            // Draw obstacle
            collisionCtx.drawImage(obstacleImg, obstacleX, obstacleY, obstacleWidth, obstacleHeight);
            
            // Get obstacle pixel data
            const obstacleData = collisionCtx.getImageData(0, 0, collisionCanvas.width, collisionCanvas.height);
            
            // Check for pixel overlap
            const pixelCollision = hasPixelOverlap(playerData.data, obstacleData.data);
            
            if (pixelCollision) {
                gameOver();
            }
        }
    }
    
    // Helper function to check for pixel overlap
    function hasPixelOverlap(playerData, obstacleData) {
        // Check for overlap of non-transparent pixels
        for (let i = 3; i < playerData.length; i += 4) {
            // If both pixels at this position are not transparent (alpha > 0)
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
        
        // Increase game speed
        if (score % 10 === 0) {
            gameSpeed += 0.5;
        }
    }
    
    // Game over
    function gameOver() {
        isGameOver = true;
        clearInterval(obstacleInterval);
        clearInterval(scoreInterval);
        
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
        
        initializeAudio(); // Make sure audio is initialized
        resetGame();
        createGround();
        
        // Create obstacles at regular intervals
        obstacleInterval = setInterval(createObstacle, 2000);
        
        // Update score
        scoreInterval = setInterval(updateScore, 100);
        
        // Game loop
        function gameLoop() {
            if (!isGameOver) {
                moveObstacles();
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
        scoreDisplay.textContent = score;
        
        if (ground) {
            ground.remove();
        }
    }
    
    // Play sound safely
    function playSound(sound) {
        if (audioInitialized) {
            // Clone the audio to allow overlapping sounds
            const soundClone = sound.cloneNode();
            soundClone.play().catch(error => {
                console.log("Could not play sound:", error);
            });
        }
    }
    
    // Event Listeners
    startButton.addEventListener('click', startGame);
    restartButton.addEventListener('click', startGame);
    
    // Try to initialize audio on any user interaction with the page
    document.addEventListener('click', initializeAudio, { once: true });
    document.addEventListener('touchstart', initializeAudio, { once: true });
    document.addEventListener('keydown', initializeAudio, { once: true });
    
    // Jump on click/tap
    document.addEventListener('click', jump);
    document.addEventListener('touchstart', jump);
    document.addEventListener('keydown', (e) => {
        if (e.code === 'Space') {
            jump();
        }
    });
});