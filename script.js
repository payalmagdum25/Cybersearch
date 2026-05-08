document.addEventListener('DOMContentLoaded', () => {
    initParticles();
    
    // --- Google Search Functionality ---
    const searchInput = document.getElementById('search-input');
    const btnSearch = document.getElementById('btn-search');
    
    const performSearch = () => {
        const query = searchInput.value.trim();
        if (query) {
            window.open(`https://www.google.com/search?q=${encodeURIComponent(query)}`, '_blank');
        }
    };

    if (searchInput) {
        searchInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                performSearch();
            }
        });
    }

    if (btnSearch) {
        btnSearch.addEventListener('click', performSearch);
    }
    // ------------------------------------
    
    let physicsStarted = false;
    
    // Start physics on first interaction
    const startPhysics = () => {
        if (physicsStarted) return;
        physicsStarted = true;
        
        // Remove pre-physics class to switch styles if needed
        document.getElementById('ui-container').classList.remove('pre-physics');
        
        initMatterJS();
    };

    window.addEventListener('mousemove', startPhysics, { once: true });
    window.addEventListener('click', startPhysics, { once: true });
    window.addEventListener('touchstart', startPhysics, { once: true });
    
    // Fallback if no interaction after 2.5 seconds
    setTimeout(startPhysics, 2500);
});

// Particle Background Animation
function initParticles() {
    const canvas = document.getElementById('bg-canvas');
    const ctx = canvas.getContext('2d');
    
    let width = canvas.width = window.innerWidth;
    let height = canvas.height = window.innerHeight;
    
    window.addEventListener('resize', () => {
        width = canvas.width = window.innerWidth;
        height = canvas.height = window.innerHeight;
    });

    const particles = [];
    const particleCount = 100;
    
    for (let i = 0; i < particleCount; i++) {
        particles.push({
            x: Math.random() * width,
            y: Math.random() * height,
            vx: (Math.random() - 0.5) * 2,
            vy: (Math.random() - 0.5) * 2,
            size: Math.random() * 2 + 1,
            color: Math.random() > 0.5 ? '#0ff' : '#f0f'
        });
    }

    function animate() {
        ctx.fillStyle = 'rgba(5, 5, 5, 0.2)';
        ctx.fillRect(0, 0, width, height);
        
        particles.forEach(p => {
            p.x += p.vx;
            p.y += p.vy;
            
            if (p.x < 0 || p.x > width) p.vx *= -1;
            if (p.y < 0 || p.y > height) p.vy *= -1;
            
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fillStyle = p.color;
            ctx.shadowBlur = 10;
            ctx.shadowColor = p.color;
            ctx.fill();
        });
        
        // Draw lines between close particles
        for (let i = 0; i < particles.length; i++) {
            for (let j = i + 1; j < particles.length; j++) {
                const dx = particles[i].x - particles[j].x;
                const dy = particles[i].y - particles[j].y;
                const dist = Math.sqrt(dx * dx + dy * dy);
                
                if (dist < 120) {
                    ctx.beginPath();
                    ctx.strokeStyle = `rgba(0, 255, 255, ${1 - dist/120})`;
                    ctx.lineWidth = 0.5;
                    ctx.moveTo(particles[i].x, particles[i].y);
                    ctx.lineTo(particles[j].x, particles[j].y);
                    ctx.stroke();
                }
            }
        }
        
        requestAnimationFrame(animate);
    }
    
    animate();
}

// Matter.js Physics Engine
function initMatterJS() {
    const Engine = Matter.Engine,
          Render = Matter.Render,
          Runner = Matter.Runner,
          Bodies = Matter.Bodies,
          Composite = Matter.Composite,
          Mouse = Matter.Mouse,
          MouseConstraint = Matter.MouseConstraint;

    const engine = Engine.create();
    const world = engine.world;
    
    // Add mild downward gravity (1 is default, 0 is zero gravity, negative is anti-gravity)
    // The prompt says "Anti Gravity" or "falling gravity physics". 
    // Usually Google Gravity means things fall. Let's make them fall to the bottom.
    engine.gravity.y = 1;

    let width = window.innerWidth;
    let height = window.innerHeight;

    const domElements = document.querySelectorAll('.physics-element');
    const bodiesMap = [];

    // Create boundaries (walls, floor, ceiling) far enough to not be seen but keep elements in
    const thickness = 1000;
    const boundsOptions = { isStatic: true, render: { visible: false } };
    
    let ground = Bodies.rectangle(width / 2, height + thickness / 2, width * 5, thickness, boundsOptions);
    let leftWall = Bodies.rectangle(0 - thickness / 2, height / 2, thickness, height * 5, boundsOptions);
    let rightWall = Bodies.rectangle(width + thickness / 2, height / 2, thickness, height * 5, boundsOptions);
    let ceiling = Bodies.rectangle(width / 2, 0 - thickness / 2, width * 5, thickness, boundsOptions);

    Composite.add(world, [ground, leftWall, rightWall, ceiling]);

    // Setup DOM elements as physics bodies
    domElements.forEach(el => {
        // Force the element to absolute positioning based on its current rendered place
        const rect = el.getBoundingClientRect();
        
        // Assign inline styles to detach from document flow
        el.style.position = 'absolute';
        el.style.top = '0px';
        el.style.left = '0px';
        el.style.width = rect.width + 'px';
        el.style.height = rect.height + 'px';
        el.style.margin = '0px';
        
        const x = rect.left + rect.width / 2;
        const y = rect.top + rect.height / 2;
        
        const body = Bodies.rectangle(x, y, rect.width, rect.height, {
            restitution: 0.6, // Bounciness
            friction: 0.1,
            frictionAir: 0.01,
            density: 0.001
        });
        
        // Add random scatter velocity
        Matter.Body.setVelocity(body, {
            x: (Math.random() - 0.5) * 15,
            y: -Math.random() * 10
        });
        Matter.Body.setAngularVelocity(body, (Math.random() - 0.5) * 0.2);
        
        Composite.add(world, body);
        bodiesMap.push({ body, el });
    });

    // Add mouse control
    const mouse = Mouse.create(document.body);
    const mouseConstraint = MouseConstraint.create(engine, {
        mouse: mouse,
        constraint: {
            stiffness: 0.2,
            render: { visible: false }
        }
    });
    Composite.add(world, mouseConstraint);

    // Keep mouse in sync with scrolling (though overflow is hidden)
    mouseConstraint.mouse.element.removeEventListener("mousewheel", mouseConstraint.mouse.mousewheel);
    mouseConstraint.mouse.element.removeEventListener("DOMMouseScroll", mouseConstraint.mouse.mousewheel);

    // Run Engine directly or via Runner
    const runner = Runner.create();
    Runner.run(runner, engine);
    
    // Sync loop for DOM
    (function sync() {
        bodiesMap.forEach(item => {
            const pos = item.body.position;
            const angle = item.body.angle;
            
            item.el.style.transform = `translate(${pos.x - item.el.offsetWidth / 2}px, ${pos.y - item.el.offsetHeight / 2}px) rotate(${angle}rad)`;
        });
        
        requestAnimationFrame(sync);
    })();

    // Handle Resize
    window.addEventListener('resize', () => {
        width = window.innerWidth;
        height = window.innerHeight;
        
        Matter.Body.setPosition(ground, { x: width / 2, y: height + thickness / 2 });
        Matter.Body.setPosition(rightWall, { x: width + thickness / 2, y: height / 2 });
        Matter.Body.setPosition(ceiling, { x: width / 2, y: 0 - thickness / 2 });
    });
}