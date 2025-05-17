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
    
    // Check collision
    function checkCollision(obstacle) {
        const playerRect = player.getBoundingClientRect();
        const obstacleRect = obstacle.element.getBoundingClientRect();
        
        if (
            playerRect.left < obstacleRect.right &&
            playerRect.right > obstacleRect.left &&
            playerRect.top < obstacleRect.bottom &&
            playerRect.bottom > obstacleRect.top
        ) {
            gameOver();
        }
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