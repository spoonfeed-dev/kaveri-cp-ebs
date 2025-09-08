class SmartBookingPortal {
    constructor() {
        this.currentStep = 1;
        this.bookingData = {};
        this.allVenues = [];
        this.allMenus = [];
        this.selectedCateringOption = null;
        this.selectedMenuPackage = null;
        this.init();
    }

    async init() {
        // Set minimum date to today
        const today = new Date().toISOString().split('T')[0];
        document.getElementById('eventDate').min = today;
        
        this.setupEventListeners();
        this.setupNavigationListeners();
        
        console.log('Loading venues...');
        await this.loadVenues();
        console.log('Loading menu packages...');
        await this.loadMenuPackages();
        console.log('Initialization complete. allMenus:', this.allMenus);
    }

    setupEventListeners() {
        // Duration display update
        const startTimeSelect = document.getElementById('startTime');
        const durationInput = document.getElementById('duration');
        if (startTimeSelect && durationInput) {
            startTimeSelect.addEventListener('change', () => this.updateDurationDisplay());
            durationInput.addEventListener('input', () => this.updateDurationDisplay());
        }

        // Catering option selection
        document.querySelectorAll('.catering-card').forEach(card => {
            card.addEventListener('click', (e) => {
                this.selectCateringOption(e.currentTarget.dataset.option);
            });
        });
    }

    setupNavigationListeners() {
        // Navigation button listeners
        const nextToStep2 = document.getElementById('nextToStep2');
        const backToStep1 = document.getElementById('backToStep1');
        const nextToStep3 = document.getElementById('nextToStep3');
        const backToStep2 = document.getElementById('backToStep2');
        const searchVenuesBtn = document.getElementById('searchVenuesBtn');
        const backToStep3 = document.getElementById('backToStep3');

        if (nextToStep2) {
            nextToStep2.addEventListener('click', () => this.nextStep(2));
        }
        if (backToStep1) {
            backToStep1.addEventListener('click', () => this.prevStep(1));
        }
        if (nextToStep3) {
            nextToStep3.addEventListener('click', () => this.nextStep(3));
        }
        if (backToStep2) {
            backToStep2.addEventListener('click', () => this.prevStep(2));
        }
        if (searchVenuesBtn) {
            searchVenuesBtn.addEventListener('click', () => this.searchVenues());
        }
        if (backToStep3) {
            backToStep3.addEventListener('click', () => this.prevStep(3));
        }
    }

    async loadVenues() {
        try {
            const snapshot = await db.collection('venues').orderBy('name').get();
            if (snapshot.empty) {
                this.allVenues = this.getSampleVenues();
            } else {
                this.allVenues = [];
                snapshot.forEach(doc => {
                    const venueData = { id: doc.id, ...doc.data() };
                    
                    // Process venue images
                    if (venueData.images && Array.isArray(venueData.images) && venueData.images.length > 0) {
                        venueData.imageUrl = venueData.images[0].url;
                        venueData.allImages = venueData.images;
                    } else {
                        venueData.imageUrl = 'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=800&h=240&q=80';
                        venueData.allImages = [];
                    }

                    // Ensure required fields have default values
                    venueData.rating = venueData.rating || 4.5;
                    venueData.basePriceHourly = venueData.price || venueData.basePriceHourly || 0;
                    
                    this.allVenues.push(venueData);
                });
            }
        } catch (error) {
            console.error('Error loading venues:', error);
            this.allVenues = this.getSampleVenues();
            this.showToast('Using offline data', 'info');
        }
    }

    getSampleVenues() {
        return [
            {
                id: '1',
                name: 'Royal Garden Ballroom',
                location: 'Mumbai, Bandra West',
                capacity: 200,
                basePriceHourly: 3500,
                area: '2500 sq ft',
                amenities: ['AC', 'Parking', 'Catering', 'WiFi', 'Sound System'],
                imageUrl: 'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=800&h=240&q=80',
                rating: 4.8,
                allImages: []
            },
            {
                id: '2',
                name: 'City Convention Center',
                location: 'Delhi, Connaught Place',
                capacity: 500,
                basePriceHourly: 5500,
                area: '4000 sq ft',
                amenities: ['WiFi', 'AC', 'Projector', 'Parking', 'Stage'],
                imageUrl: 'https://images.unsplash.com/photo-1464366400600-7168b8af9bc3?auto=format&fit=crop&w=800&h=240&q=80',
                rating: 4.6,
                allImages: []
            },
            {
                id: '3',
                name: 'Paradise Banquet Hall',
                location: 'Bangalore, Koramangala',
                capacity: 150,
                basePriceHourly: 2500,
                area: '1800 sq ft',
                amenities: ['Parking', 'Catering', 'Music System', 'AC'],
                imageUrl: 'https://images.unsplash.com/photo-1505373877841-8d25f7d46678?auto=format&fit=crop&w=800&h=240&q=80',
                rating: 4.7,
                allImages: []
            },
            {
                id: '4',
                name: 'Grand Celebration Hall',
                location: 'Pune, Baner',
                capacity: 300,
                basePriceHourly: 4200,
                area: '3200 sq ft',
                amenities: ['AC', 'Parking', 'Kitchen', 'WiFi', 'Sound System'],
                imageUrl: 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?auto=format&fit=crop&w=800&h=240&q=80',
                rating: 4.9,
                allImages: []
            }
        ];
    }

    async loadMenuPackages() {
        try {
            const snapshot = await db.collection('menus').orderBy('pricePerPlate').get();
            if (snapshot.empty) {
                this.allMenus = this.getSampleMenus();
            } else {
                this.allMenus = [];
                snapshot.forEach(doc => {
                    this.allMenus.push({ id: doc.id, ...doc.data() });
                });
            }
        } catch (error) {
            console.error('Error loading menus:', error);
            this.allMenus = this.getSampleMenus();
        }
    }

    getSampleMenus() {
        return [
            {
                id: 'menu1',
                name: 'Standard Package',
                description: 'Delicious vegetarian and non-vegetarian options with basic desserts',
                pricePerPlate: 350,
                items: ['Welcome Drink', 'Starter', 'Main Course', 'Dessert'],
                category: 'standard'
            },
            {
                id: 'menu2',
                name: 'Premium Package',
                description: 'Gourmet meals with premium ingredients and extensive variety',
                pricePerPlate: 550,
                items: ['Welcome Drink', '2 Starters', '3 Main Courses', '2 Desserts', 'Live Counter'],
                category: 'premium'
            },
            {
                id: 'menu3',
                name: 'Luxury Package',
                description: 'Five-star dining experience with exotic cuisines and live cooking',
                pricePerPlate: 750,
                items: ['Welcome Drink', '3 Starters', '4 Main Courses', '3 Desserts', '2 Live Counters', 'Premium Service'],
                category: 'luxury'
            }
        ];
    }

    updateDurationDisplay() {
        const startTime = document.getElementById('startTime').value;
        const duration = parseFloat(document.getElementById('duration').value);
        const display = document.getElementById('durationDisplay');
        const timeDisplay = document.getElementById('timeDisplay');

        if (startTime && duration && duration > 0) {
            const [startHour, startMinute] = startTime.split(':').map(Number);
            const endHour = startHour + Math.floor(duration);
            const endMinute = startMinute + Math.round((duration % 1) * 60);
            
            const adjustedEndHour = endHour + Math.floor(endMinute / 60);
            const adjustedEndMinute = endMinute % 60;
            
            const endTime = `${adjustedEndHour.toString().padStart(2, '0')}:${adjustedEndMinute.toString().padStart(2, '0')}`;
            
            timeDisplay.textContent = `${this.formatTime(startTime)} to ${this.formatTime(endTime)}`;
            display.classList.remove('hidden');
        } else {
            display.classList.add('hidden');
        }
    }

    formatTime(time24) {
        const [hours, minutes] = time24.split(':');
        const hour12 = hours % 12 || 12;
        const ampm = hours < 12 ? 'AM' : 'PM';
        return `${hour12}:${minutes} ${ampm}`;
    }

    selectCateringOption(option) {
        this.selectedCateringOption = option;

        // Update visual selection
        document.querySelectorAll('.catering-card').forEach(card => {
            card.classList.remove('selected');
        });
        document.querySelector(`[data-option="${option}"]`).classList.add('selected');

        // Show/hide menu selection
        const menuSelection = document.getElementById('menuSelection');
        const continueBtn = document.getElementById('searchVenuesBtn');

        if (option === 'with-catering') {
            menuSelection.classList.remove('hidden');
            this.renderMenuPackages();
            continueBtn.disabled = true; // Require menu selection
        } else {
            menuSelection.classList.add('hidden');
            this.selectedMenuPackage = null;
            continueBtn.disabled = false;
        }
    }

    renderMenuPackages() {
        const container = document.getElementById('menuPackages');
        if (!this.allMenus || !Array.isArray(this.allMenus) || this.allMenus.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-utensils"></i>
                    <p>Menu packages will appear here once they're loaded.</p>
                    <p>Try adjusting your criteria or contact us for more options.</p>
                </div>
            `;
            return;
        }

        container.innerHTML = this.allMenus.map(menu => `
            <div class="menu-package" data-menu-id="${menu.id}" onclick="smartBooking.selectMenuPackage('${menu.id}')">
                <h4>${menu.name}</h4>
                <p class="menu-description">${menu.description}</p>
                <div class="menu-items">
                    ${menu.items ? menu.items.map(item => `<span class="menu-item">• ${item}</span>`).join('') : ''}
                </div>
                <div class="menu-price">₹${menu.pricePerPlate}/plate</div>
            </div>
        `).join('');
    }

    selectMenuPackage(menuId) {
        this.selectedMenuPackage = menuId;

        // Update visual selection
        document.querySelectorAll('.menu-package').forEach(pkg => {
            pkg.classList.remove('selected');
        });
        document.querySelector(`[data-menu-id="${menuId}"]`).classList.add('selected');

        // Enable continue button
        document.getElementById('searchVenuesBtn').disabled = false;
    }

    // Enhanced venue search with availability checking
    async searchVenues() {
        console.log('🔍 Starting venue search with availability check');

        // Collect booking criteria
        this.bookingData = {
            eventDate: document.getElementById('eventDate').value,
            startTime: document.getElementById('startTime').value,
            duration: parseFloat(document.getElementById('duration').value),
            guests: parseInt(document.getElementById('guests').value),
            cateringOption: this.selectedCateringOption,
            menuPackageId: this.selectedMenuPackage
        };

        // Validate required fields
        if (!this.bookingData.eventDate || !this.bookingData.startTime || !this.bookingData.duration || !this.bookingData.guests) {
            this.showToast('Please fill in all required fields', 'error');
            return;
        }

        // Show loading
        this.showSearchingState(true);

        try {
            // Fetch available venues (excluding overlapping bookings)
            const availableVenues = await this.fetchAvailableVenues(
                this.bookingData.eventDate,
                this.bookingData.startTime,
                this.bookingData.duration
            );

            // Filter by capacity
            const suitableVenues = availableVenues.filter(venue => 
                venue.capacity >= this.bookingData.guests
            );

            // Store available venues
            this.availableVenues = suitableVenues;

            console.log(`✅ Found ${suitableVenues.length} available venues`);

            // Render results
            this.renderVenueResults(suitableVenues);

            // Move to next step
            this.nextStep(3);

        } catch (error) {
            console.error('❌ Error searching venues:', error);
            this.showToast('Error searching venues. Please try again.', 'error');
        }

        this.showSearchingState(false);
    }

    // Core availability checking function
    async fetchAvailableVenues(eventDate, startTime, duration) {
    console.log('🔍 Checking venue availability for:', { eventDate, startTime, duration });

    // Convert start time to minutes for easier comparison
    const requestedStart = this.timeToMinutes(startTime);
    const requestedEnd = requestedStart + (duration * 60);

    try {
        // FIXED: Query ALL booking structures to include walk-in bookings
        
        // Query 1: Online bookings with eventDetails.date
        const onlineBookingsQuery = db.collection('bookings')
            .where('eventDetails.date', '==', eventDate)
            .where('status', '==', 'confirmed');

        // Query 2: Walk-in bookings with eventDate (old structure)
        const walkinBookingsQuery = db.collection('bookings')
            .where('eventDate', '==', eventDate)
            .where('status', '==', 'confirmed');

        const [onlineSnapshot, walkinSnapshot] = await Promise.all([
            onlineBookingsQuery.get(),
            walkinBookingsQuery.get()
        ]);

        // Step 2: Collect all booked venue IDs with time conflicts
        const bookedVenueIds = new Set();

        // Process online bookings
        onlineSnapshot.forEach(doc => {
            const booking = doc.data();
            this.checkBookingOverlapEnhanced(booking, requestedStart, requestedEnd, bookedVenueIds, 'online');
        });

        // Process walk-in bookings  
        walkinSnapshot.forEach(doc => {
            const booking = doc.data();
            this.checkBookingOverlapEnhanced(booking, requestedStart, requestedEnd, bookedVenueIds, 'walk-in');
        });

        console.log('🚫 Venues with conflicting bookings:', Array.from(bookedVenueIds));

        // Step 3: Filter out booked venues
        const availableVenues = this.allVenues.filter(venue => 
            !bookedVenueIds.has(venue.id)
        );

        console.log(`✅ Available venues: ${availableVenues.length}/${this.allVenues.length}`);
        
        return availableVenues;

    } catch (error) {
        console.error('❌ Error checking availability:', error);
        // Return all venues if check fails (fallback)
        return this.allVenues;
    }
}

    // Check if a booking overlaps with requested time
    checkBookingOverlapEnhanced(booking, requestedStart, requestedEnd, bookedVenueIds, bookingType) {
    // Get booking time details based on booking type
    let bookingStart, bookingDuration, venueId;

    if (bookingType === 'online' || booking.eventDetails) {
        // Online booking structure
        bookingStart = booking.eventDetails?.startTime;
        bookingDuration = booking.eventDetails?.duration;
        venueId = booking.venueId || booking.selectedVenue;
    } else {
        // Walk-in booking structure (old format)
        bookingStart = booking.eventTime || booking.startTime;
        bookingDuration = booking.eventDuration || booking.duration || 4; // Default 4 hours
        venueId = booking.selectedVenue || booking.venueId;
    }

    if (!bookingStart || !bookingDuration || !venueId) {
        console.log('⚠️ Skipping invalid booking:', booking.id);
        return; // Skip invalid bookings
    }

    // Convert booking time to minutes
    const bookingStartMinutes = this.timeToMinutes(bookingStart);
    const bookingEndMinutes = bookingStartMinutes + (bookingDuration * 60);

    // Overlap detection logic:
    // Two time intervals overlap if: start1 < end2 AND end1 > start2
    const hasOverlap = (requestedStart < bookingEndMinutes) && (requestedEnd > bookingStartMinutes);

    if (hasOverlap) {
        console.log(`⚠️ Overlap found for venue ${venueId} (${bookingType}):`, {
            existing: `${bookingStart} (${bookingDuration}h)`,
            requested: `${this.minutesToTime(requestedStart)} (${(requestedEnd - requestedStart) / 60}h)`,
            customer: booking.customer?.name || booking.customerName || 'Unknown'
        });
        bookedVenueIds.add(venueId);
    }
}

    // Utility functions for time conversion
    timeToMinutes(timeStr) {
        const [hours, minutes] = timeStr.split(':').map(Number);
        return hours * 60 + minutes;
    }

    minutesToTime(minutes) {
        const hours = Math.floor(minutes / 60);
        const mins = minutes % 60;
        return `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}`;
    }

    renderVenueResults(venues) {
        const container = document.getElementById('venueResults');
        
        if (venues.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-calendar-times"></i>
                    <h3>No venues available</h3>
                    <p>Sorry, no venues are available for your selected date and time.</p>
                    <p>Please try selecting a different date, time, or duration.</p>
                    <button class="btn btn-primary" onclick="smartBooking.prevStep(2)">
                        <i class="fas fa-arrow-left"></i> Change Date & Time
                    </button>
                </div>
            `;
            return;
        }

        container.innerHTML = `
            <div class="results-header">
                <h3>🎉 Found ${venues.length} available venue${venues.length !== 1 ? 's' : ''}!</h3>
                <p>Perfect matches for ${this.formatTime(this.bookingData.startTime)} on ${new Date(this.bookingData.eventDate).toLocaleDateString()}</p>
            </div>
            <div class="venues-grid">
                ${venues.map(venue => this.createVenueCard(venue)).join('')}
            </div>
        `;
    }

    // **FIXED: Correct pricing logic based on catering option**
    createVenueCard(venue) {
        let totalPrice = 0;
        let venuePrice = 0;
        let cateringPrice = 0;

        // **CORRECT PRICING LOGIC:**
        if (this.selectedCateringOption === 'venue-only') {
            // Venue-only: Charge venue base price * duration
            venuePrice = venue.basePriceHourly * this.bookingData.duration;
            totalPrice = venuePrice;
        } else if (this.selectedCateringOption === 'with-catering' && this.selectedMenuPackage) {
            // With catering: Charge only menu package price * guests (no venue base price)
            const selectedMenu = this.allMenus.find(m => m.id === this.selectedMenuPackage);
            if (selectedMenu) {
                cateringPrice = selectedMenu.pricePerPlate * this.bookingData.guests;
                totalPrice = cateringPrice;
                venuePrice = 0; // No venue base price when catering is included
            }
        }

        return `
            <div class="venue-card" data-venue-id="${venue.id}">
                <div class="venue-image-container">
                    <img src="${venue.imageUrl}" alt="${venue.name}" class="venue-image">
                    <div class="availability-badge badge-available">
                        <i class="fas fa-check-circle"></i> Available
                    </div>
                    ${venue.allImages && venue.allImages.length > 1 ? 
                        `<div class="image-count-badge">
                            <i class="fas fa-images"></i> ${venue.allImages.length}
                        </div>` : ''
                    }
                </div>
                
                <div class="venue-content">
                    <div class="venue-header">
                        <h3 class="venue-name">${venue.name}</h3>
                        <div class="venue-rating">
                            <i class="fas fa-star"></i> ${venue.rating}
                        </div>
                    </div>

                    <div class="venue-details">
                        <div class="venue-detail">
                            <div class="detail-icon"><i class="fas fa-map-marker-alt"></i></div>
                            <div class="detail-content">
                                <div class="detail-label">Location</div>
                                <div class="detail-value">${venue.location}</div>
                            </div>
                        </div>
                        
                        <div class="venue-detail">
                            <div class="detail-icon"><i class="fas fa-users"></i></div>
                            <div class="detail-content">
                                <div class="detail-label">Capacity</div>
                                <div class="detail-value">${venue.capacity} guests</div>
                            </div>
                        </div>

                        <div class="venue-detail">
                            <div class="detail-icon"><i class="fas fa-expand"></i></div>
                            <div class="detail-content">
                                <div class="detail-label">Area</div>
                                <div class="detail-value">${venue.area || 'Contact for details'}</div>
                            </div>
                        </div>

                        <div class="venue-detail">
                            <div class="detail-icon"><i class="fas fa-clock"></i></div>
                            <div class="detail-content">
                                <div class="detail-label">Duration</div>
                                <div class="detail-value">${this.bookingData.duration} hours</div>
                            </div>
                        </div>
                    </div>

                    <div class="availability-status status-available">
                        <i class="fas fa-check-circle"></i>
                        Available for your selected date and time
                    </div>

                    <div class="pricing-breakdown">
                        ${this.selectedCateringOption === 'venue-only' ? `
                            <div class="price-row">
                                <span>Venue Rental (${this.bookingData.duration} hours)</span>
                                <span>₹${venuePrice.toLocaleString()}</span>
                            </div>
                        ` : this.selectedCateringOption === 'with-catering' ? `
                            <div class="price-row">
                                <span>Catering Package (${this.bookingData.guests} guests)</span>
                                <span>₹${cateringPrice.toLocaleString()}</span>
                            </div>
                            <div class="price-row">
                                <small style="color: var(--success); font-style: italic;">
                                    <i class="fas fa-info-circle"></i> Venue rental included with catering
                                </small>
                            </div>
                        ` : ''}
                        <div class="price-row">
                            <strong>Total Amount</strong>
                            <strong>₹${totalPrice.toLocaleString()}</strong>
                        </div>
                    </div>

                    <div class="amenities-list">
                        ${venue.amenities ? venue.amenities.map(amenity => 
                            `<span class="amenity-tag">
                                <i class="fas fa-check"></i> ${amenity}
                            </span>`
                        ).join('') : ''}
                    </div>

                    <button class="btn btn-success" onclick="smartBooking.selectVenue('${venue.id}')">
                        <i class="fas fa-calendar-check"></i> Book This Venue
                    </button>
                </div>
            </div>
        `;
    }

    selectVenue(venueId) {
        const selectedVenue = this.availableVenues.find(v => v.id === venueId);
        if (!selectedVenue) {
            this.showToast('Venue not found', 'error');
            return;
        }

        this.bookingData.selectedVenue = selectedVenue;
        
        // Store booking data and proceed to payment
        sessionStorage.setItem('bookingData', JSON.stringify(this.bookingData));
        
        // Redirect to payment page
        const queryParams = new URLSearchParams({
            venueId: selectedVenue.id,
            eventDate: this.bookingData.eventDate,
            startTime: this.bookingData.startTime,
            duration: this.bookingData.duration,
            guests: this.bookingData.guests,
            cateringOption: this.bookingData.cateringOption || 'venue-only',
            menuPackageId: this.bookingData.menuPackageId || '',
            totalAmount: this.calculateTotalAmount(selectedVenue)
        });

        window.location.href = `payment.html?${queryParams.toString()}`;
    }

    // **FIXED: Correct total amount calculation**
    calculateTotalAmount(venue) {
        if (this.selectedCateringOption === 'venue-only') {
            // Venue-only: Charge venue base price * duration
            return venue.basePriceHourly * this.bookingData.duration;
        } else if (this.selectedCateringOption === 'with-catering' && this.selectedMenuPackage) {
            // With catering: Charge only menu package price * guests
            const selectedMenu = this.allMenus.find(m => m.id === this.selectedMenuPackage);
            if (selectedMenu) {
                return selectedMenu.pricePerPlate * this.bookingData.guests;
            }
        }
        
        return 0;
    }

    showSearchingState(show) {
        const btn = document.getElementById('searchVenuesBtn');
        if (show) {
            btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Checking availability...';
            btn.disabled = true;
        } else {
            btn.innerHTML = '<i class="fas fa-search"></i> Search Venues';
            btn.disabled = false;
        }
    }

    // Navigation methods
    nextStep(step) {
        this.setActiveStep(step);
    }

    prevStep(step) {
        this.setActiveStep(step);
    }

    setActiveStep(stepNumber) {
        this.currentStep = stepNumber;

        // Update step indicators
        document.querySelectorAll('.step').forEach((step, index) => {
            const stepNum = index + 1;
            step.classList.remove('active', 'completed');
            
            if (stepNum === stepNumber) {
                step.classList.add('active');
            } else if (stepNum < stepNumber) {
                step.classList.add('completed');
            }
        });

        // Show/hide form sections
        document.querySelectorAll('.form-section').forEach((section, index) => {
            section.classList.toggle('active', index + 1 === stepNumber);
        });

        // Scroll to top smoothly
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    showToast(message, type = 'info') {
        const toast = document.createElement('div');
        toast.className = `toast ${type} show`;
        toast.innerHTML = `
            <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'info-circle'}"></i>
            <span>${message}</span>
        `;
        
        document.body.appendChild(toast);
        
        setTimeout(() => {
            toast.classList.remove('show');
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    }
}

// Initialize the portal
const smartBooking = new SmartBookingPortal();
window.smartBooking = smartBooking;

// Global functions for onclick handlers
window.selectMenuPackage = (menuId) => smartBooking.selectMenuPackage(menuId);
window.selectVenue = (venueId) => smartBooking.selectVenue(venueId);
