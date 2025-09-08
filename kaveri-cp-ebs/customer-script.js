document.addEventListener('DOMContentLoaded', () => {
    init();
});

let allEvents = [];
let currentFilter = 'all';

function init() {
    setupNavigation();
    setupSmoothScroll();
    loadEvents();
    setupContactForm();
}

// Navigation functionality
function setupNavigation() {
    const navToggle = document.getElementById('nav-toggle');
    const navMenu = document.getElementById('nav-menu');
    const navLinks = document.querySelectorAll('.nav-link');

    if (navToggle) {
        navToggle.addEventListener('click', () => {
            navMenu.classList.toggle('active');
        });
    }

    // Close mobile menu when clicking on links
    navLinks.forEach(link => {
        link.addEventListener('click', () => {
            navMenu.classList.remove('active');
        });
    });

    // Navbar scroll effect
    window.addEventListener('scroll', () => {
        const navbar = document.getElementById('navbar');
        if (window.scrollY > 100) {
            navbar.style.background = 'rgba(255, 255, 255, 0.98)';
        } else {
            navbar.style.background = 'rgba(255, 255, 255, 0.95)';
        }
    });
}

// Smooth scroll functionality
function setupSmoothScroll() {
    const navLinks = document.querySelectorAll('.nav-link');
    
    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const targetId = link.getAttribute('href');
            const targetElement = document.querySelector(targetId);
            
            if (targetElement) {
                const offsetTop = targetElement.offsetTop - 80;
                window.scrollTo({
                    top: offsetTop,
                    behavior: 'smooth'
                });
            }
        });
    });
}

// Scroll to events section
function scrollToEvents() {
    const eventsSection = document.getElementById('events');
    if (eventsSection) {
        const offsetTop = eventsSection.offsetTop - 80;
        window.scrollTo({
            top: offsetTop,
            behavior: 'smooth'
        });
    }
}

// Load events from Firebase - SIMPLIFIED VERSION
async function loadEvents() {
    try {
        console.log('🎭 Loading events for customers...');
        
        const eventsGrid = document.getElementById('eventsGrid');
        const noEvents = document.getElementById('noEvents');
        
        // Show loading state
        eventsGrid.innerHTML = `
            <div class="loading-events">
                <i class="fas fa-spinner fa-spin"></i>
                <p>Loading amazing events...</p>
            </div>
        `;

        // SIMPLIFIED QUERY - No where clause to avoid index issues
        const snapshot = await db.collection('events')
                                .orderBy('createdAt', 'desc')
                                .get();

        console.log('📊 Total documents found:', snapshot.size);
        
        allEvents = [];
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        snapshot.forEach(doc => {
            const eventData = { id: doc.id, ...doc.data() };
            console.log('📄 Event data:', eventData);
            
            // Filter for active events only
            if (eventData.status === 'active') {
                // Parse event date
                let eventDate;
                if (eventData.eventDate) {
                    eventDate = new Date(eventData.eventDate);
                    console.log('📅 Parsed event date:', eventDate, 'vs today:', today);
                    
                    // Show future events (including today)
                    if (eventDate >= today) {
                        allEvents.push(eventData);
                        console.log('✅ Added future event:', eventData.title);
                    } else {
                        console.log('⏰ Skipped past event:', eventData.title);
                    }
                } else {
                    // No date, still show it
                    allEvents.push(eventData);
                    console.log('📝 Added event without date:', eventData.title);
                }
            } else {
                console.log('🚫 Skipped non-active event:', eventData.title, 'Status:', eventData.status);
            }
        });

        console.log('📅 Total active future events:', allEvents.length);
        displayEvents(allEvents);

    } catch (error) {
        console.error('❌ Error loading events:', error);
        document.getElementById('eventsGrid').innerHTML = `
            <div class="loading-events">
                <i class="fas fa-exclamation-triangle"></i>
                <p>Unable to load events. Please try again later.</p>
            </div>
        `;
    }
}

// Display events in the grid
function displayEvents(events) {
    const eventsGrid = document.getElementById('eventsGrid');
    const noEvents = document.getElementById('noEvents');

    if (events.length === 0) {
        eventsGrid.style.display = 'none';
        noEvents.style.display = 'block';
        return;
    }

    eventsGrid.style.display = 'grid';
    noEvents.style.display = 'none';

    eventsGrid.innerHTML = events.map(event => createEventCard(event)).join('');
}

// Create event card HTML
// Create event card HTML - CORRECTED VERSION
function createEventCard(event) {
    const eventDate = new Date(event.eventDate);
    const formattedDate = eventDate.toLocaleDateString('en-IN', {
        weekday: 'short',
        year: 'numeric', 
        month: 'short',
        day: 'numeric'
    });

    const formattedTime = event.eventTime ? 
        new Date(`2000-01-01T${event.eventTime}`).toLocaleTimeString('en-IN', {
            hour: '2-digit',
            minute: '2-digit',
            hour12: true
        }) : '';

    const venue = getVenueName(event.venue);
    const minPrice = getMinPrice(event.pricing);
    
    // ✅ CORRECTED: Access nested artist name properly
    const artistName = event.artist?.main?.name || 'TBA';
    
    // ✅ CORRECTED: Get artist images
    const artistImages = event.artist?.main?.images || [];
    const hasArtistImage = artistImages.length > 0;

    return `
        <div class="event-card" onclick="bookEvent('${event.id}')">
            <div class="event-poster">
                ${event.posterUrl ? 
                    `<img src="${event.posterUrl}" alt="${event.title}">` :
                    `<div class="image-placeholder">
                        <i class="fas fa-calendar-star"></i>
                        <p>Event Poster</p>
                    </div>`
                }
                <div class="event-badge">${event.type || 'Event'}</div>
            </div>
            
            <div class="event-content">
                <h3 class="event-title">${event.title}</h3>
                ${artistName !== 'TBA' ? `<div class="event-artist">by ${artistName}</div>` : ''}
                
                <!-- ✅ ADDED: Artist images preview -->
                ${hasArtistImage ? `
                    <div class="artist-images-preview" style="margin-bottom: 1rem;">
                        <div class="artist-thumbnails" style="display: flex; gap: 0.3rem; margin-bottom: 0.5rem;">
                            ${artistImages.slice(0, 3).map(img => `
                                <img src="${img.url}" alt="Artist" style="width: 30px; height: 30px; border-radius: 50%; object-fit: cover; border: 2px solid var(--secondary-color);">
                            `).join('')}
                            ${artistImages.length > 3 ? `
                                <div style="width: 30px; height: 30px; border-radius: 50%; background: var(--secondary-color); color: var(--primary-color); display: flex; align-items: center; justify-content: center; font-size: 0.7rem; font-weight: 600;">
                                    +${artistImages.length - 3}
                                </div>
                            ` : ''}
                        </div>
                    </div>
                ` : ''}
                
                <div class="event-details">
                    <div class="event-detail">
                        <i class="fas fa-calendar"></i>
                        <span>${formattedDate}</span>
                    </div>
                    <div class="event-detail">
                        <i class="fas fa-clock"></i>
                        <span>${formattedTime || 'Time TBA'}</span>
                    </div>
                    <div class="event-detail">
                        <i class="fas fa-map-marker-alt"></i>
                        <span>${venue}</span>
                    </div>
                    ${event.capacity?.total ? `
                        <div class="event-detail">
                            <i class="fas fa-users"></i>
                            <span>Capacity: ${event.capacity.total}</span>
                        </div>
                    ` : ''}
                </div>
                
                <div class="event-price">
                    <div class="price-tag">
                        ${minPrice > 0 ? `₹${minPrice.toLocaleString('en-IN')} onwards` : 'Price TBA'}
                    </div>
                    <button class="book-btn" onclick="event.stopPropagation(); bookEvent('${event.id}')">
                        Book Now
                    </button>
                </div>
            </div>
        </div>
    `;
}


// Filter events
function filterEvents(type) {
    currentFilter = type;
    
    // Update filter buttons
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    event.target.classList.add('active');

    // Filter events
    let filteredEvents = allEvents;
    if (type !== 'all') {
        filteredEvents = allEvents.filter(event => event.type === type);
    }

    displayEvents(filteredEvents);
}

// Book event
function bookEvent(eventId) {
    console.log('Booking event:', eventId);
    // Redirect to booking page
    window.location.href = `book-event.html?eventId=${eventId}`;
}

// Utility functions
function getVenueName(venue) {
    const venues = {
        'hall1': 'Grand Banquet Hall',
        'hall2': 'Royal Celebration Hall',
        'garden': 'Enchanted Garden'
    };
    return venues[venue] || 'Venue TBA';
}

function getMinPrice(pricing) {
    if (!pricing) return 0;
    
    const prices = [pricing.regular, pricing.vip, pricing.earlyBird]
                  .filter(price => price > 0);
    
    return prices.length > 0 ? Math.min(...prices) : 0;
}

// Contact form
function setupContactForm() {
    const contactForm = document.getElementById('contactForm');
    if (contactForm) {
        contactForm.addEventListener('submit', (e) => {
            e.preventDefault();
            
            const name = document.getElementById('name').value;
            const email = document.getElementById('email').value;
            const phone = document.getElementById('phone').value;
            const inquiry = document.getElementById('inquiry').value;
            const message = document.getElementById('message').value;

            console.log('Contact form submitted:', { name, email, phone, inquiry, message });
            
            alert('Thank you for your inquiry! We will get back to you soon.');
            contactForm.reset();
        });
    }
}

// Expose global functions
window.scrollToEvents = scrollToEvents;
window.filterEvents = filterEvents;
window.bookEvent = bookEvent;
