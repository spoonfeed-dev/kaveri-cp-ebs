// Global State Management
let bookingState = {
    currentEvent: null,
    selectedTickets: {},
    selectedCatering: {},
    customerInfo: {},
    totals: {
        tickets: 0,
        catering: 0,
        convenience: 0,
        discount: 0,
        final: 0
    },
    bookingInProgress: false
};

// Initialize booking page
document.addEventListener('DOMContentLoaded', () => {
    const urlParams = new URLSearchParams(window.location.search);
    const eventId = urlParams.get('eventId');
    
    if (!eventId) {
        showError('No event selected. Redirecting to events page...');
        setTimeout(() => window.location.href = 'index.html', 2000);
        return;
    }
    
    initializeBooking(eventId);
});

// Initialize booking process
async function initializeBooking(eventId) {
    try {
        showLoading('Loading event details...');
        
        const eventDoc = await db.collection('events').doc(eventId).get();
        
        if (!eventDoc.exists) {
            throw new Error('Event not found');
        }
        
        bookingState.currentEvent = { id: eventId, ...eventDoc.data() };
        
        // Populate UI with event data
        displayEventDetails();
        setupTicketOptions();
        setupCateringOptions();
        initializeQuantitySelectors();
        
        hideLoading();
        
    } catch (error) {
        console.error('Error loading event:', error);
        showError('Failed to load event details. Please refresh the page.');
    }
}

// Display comprehensive event details
function displayEventDetails() {
    const event = bookingState.currentEvent;
    
    // Basic event information
    document.getElementById('eventTitle').textContent = event.title;
    document.getElementById('eventDescriptionText').textContent = event.description || 'No description available';
    
    // Event poster
    const posterImg = document.getElementById('eventPoster');
    if (event.posterUrl) {
        posterImg.src = event.posterUrl;
        posterImg.alt = event.title;
    } else {
        posterImg.style.display = 'none';
    }
    
    // Event badges
    document.getElementById('eventType').textContent = event.type || 'Event';
    document.getElementById('eventStatus').textContent = 'Available';
    
    // Event meta information
    const eventDate = new Date(event.eventDate);
    const dateStr = eventDate.toLocaleDateString('en-IN', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
    const timeStr = event.eventTime ? `${event.eventTime}` : 'Time TBA';
    document.getElementById('eventDateTime').textContent = `${dateStr} • ${timeStr}`;
    
    // Venue information
    const venues = {
        'hall1': 'Grand Banquet Hall 1 (150 capacity)',
        'hall2': 'Royal Celebration Hall 2 (200 capacity)',
        'garden': 'Enchanted Garden (300 capacity)'
    };
    document.getElementById('eventVenue').textContent = venues[event.venue] || event.venue || 'Venue TBA';
    
    // Duration
    const duration = event.duration ? `${event.duration} hours` : 'Duration TBA';
    document.getElementById('eventDuration').textContent = duration;
    
    // Artist information
    displayArtistInformation();
    
    // Amenities
    displayAmenities();
}

// Display artist information with images
function displayArtistInformation() {
    const event = bookingState.currentEvent;
    const artistSection = document.getElementById('artistSection');
    
    if (!event.artist || !event.artist.main || !event.artist.main.name) {
        artistSection.style.display = 'none';
        return;
    }
    
    const mainArtistContainer = document.getElementById('mainArtist');
    const supportingContainer = document.getElementById('supportingArtists');
    
    // Main artist
    const mainArtist = event.artist.main;
    let artistHTML = `
        <div class="artist-info">
            <h4>${mainArtist.name}</h4>
            <p>${mainArtist.genre || 'Performer'} • ${mainArtist.description || 'Main performer'}</p>
        </div>
    `;
    
    // Add artist images if available
    if (mainArtist.images && mainArtist.images.length > 0) {
        const imagesHTML = `
            <div class="artist-images">
                ${mainArtist.images.slice(0, 3).map(img => `
                    <img src="${img.url}" alt="${mainArtist.name}" class="artist-image">
                `).join('')}
            </div>
        `;
        artistHTML = imagesHTML + artistHTML;
    }
    
    mainArtistContainer.innerHTML = artistHTML;
    
    // Supporting artists
    if (event.artist.supporting && event.artist.supporting.names && event.artist.supporting.names.length > 0) {
        supportingContainer.innerHTML = event.artist.supporting.names.map(name => `
            <span class="supporting-artist">${name}</span>
        `).join('');
    }
}

// Display amenities
function displayAmenities() {
    const event = bookingState.currentEvent;
    const amenitiesSection = document.getElementById('amenitiesSection');
    const amenitiesList = document.getElementById('amenitiesList');
    
    if (!event.amenities || event.amenities.length === 0) {
        amenitiesSection.style.display = 'none';
        return;
    }
    
    const amenityIcons = {
        'parking': 'fas fa-parking',
        'food': 'fas fa-utensils',
        'photography': 'fas fa-camera',
        'decoration': 'fas fa-star',
        'sound': 'fas fa-volume-up',
        'security': 'fas fa-shield-alt'
    };
    
    const amenityLabels = {
        'parking': 'Free Parking',
        'food': 'Food & Beverages',
        'photography': 'Photography',
        'decoration': 'Event Decoration',
        'sound': 'Sound System',
        'security': '24/7 Security'
    };
    
    amenitiesList.innerHTML = event.amenities.map(amenity => `
        <div class="amenity-tag">
            <i class="${amenityIcons[amenity] || 'fas fa-check'}"></i>
            <span>${amenityLabels[amenity] || amenity}</span>
        </div>
    `).join('');
}

// Setup ticket selection options
function setupTicketOptions() {
    const event = bookingState.currentEvent;
    const ticketContainer = document.getElementById('ticketOptions');
    const pricing = event.pricing || {};
    const capacity = event.capacity || {};
    
    let ticketHTML = '';
    
    // Early Bird tickets (if still available)
    if (pricing.earlyBird > 0 && event.earlyBirdDeadline) {
        const deadline = new Date(event.earlyBirdDeadline);
        const now = new Date();
        
        if (now <= deadline) {
            ticketHTML += createTicketOption({
                type: 'earlyBird',
                name: 'Early Bird Special',
                price: pricing.earlyBird,
                originalPrice: pricing.regular,
                availability: capacity.regular || 100,
                description: `Limited time offer! Valid until ${deadline.toLocaleDateString('en-IN')}`,
                isSpecial: true
            });
            bookingState.selectedTickets.earlyBird = { quantity: 0, price: pricing.earlyBird };
        }
    }
    
    // Regular tickets
    if (pricing.regular > 0) {
        ticketHTML += createTicketOption({
            type: 'regular',
            name: 'General Admission',
            price: pricing.regular,
            availability: capacity.regular || 100,
            description: 'Standard event access with all basic amenities'
        });
        bookingState.selectedTickets.regular = { quantity: 0, price: pricing.regular };
    }
    
    // VIP tickets
    if (pricing.vip > 0) {
        ticketHTML += createTicketOption({
            type: 'vip',
            name: 'VIP Experience',
            price: pricing.vip,
            availability: capacity.vip || 50,
            description: 'Premium seating with exclusive access and complimentary refreshments',
            isPremium: true
        });
        bookingState.selectedTickets.vip = { quantity: 0, price: pricing.vip };
    }
    
    ticketContainer.innerHTML = ticketHTML;
}

// Create ticket option HTML
function createTicketOption(options) {
    const { type, name, price, originalPrice, availability, description, isSpecial, isPremium } = options;
    
    return `
        <div class="ticket-option" id="ticket_${type}">
            <div class="ticket-header">
                <div class="ticket-name">
                    ${name}
                    ${isSpecial ? '<span style="color: #e50914; font-size: 12px; margin-left: 8px;">LIMITED TIME</span>' : ''}
                    ${isPremium ? '<span style="color: #ffc107; font-size: 12px; margin-left: 8px;">PREMIUM</span>' : ''}
                </div>
                <div class="ticket-price">
                    ${originalPrice ? `<span style="text-decoration: line-through; color: #999; font-size: 14px;">₹${originalPrice.toLocaleString('en-IN')}</span>` : ''}
                    ₹${price.toLocaleString('en-IN')}
                </div>
            </div>
            
            <div class="ticket-details">
                ${description}
                <br><strong>Available:</strong> ${availability} tickets
            </div>
            
            <div class="quantity-selector">
                <span>Quantity:</span>
                <div class="quantity-controls">
                    <button class="qty-btn" onclick="updateTicketQuantity('${type}', -1)">−</button>
                    <div class="qty-display" id="qty_${type}">0</div>
                    <button class="qty-btn" onclick="updateTicketQuantity('${type}', 1)">+</button>
                </div>
                <span class="subtotal">Subtotal: ₹<span id="subtotal_${type}">0</span></span>
            </div>
        </div>
    `;
}

// Setup catering options
function setupCateringOptions() {
    const event = bookingState.currentEvent;
    const cateringSection = document.getElementById('cateringSection');
    
    if (!event.catering || !event.catering.enabled || !event.catering.categories.length) {
        cateringSection.style.display = 'none';
        return;
    }
    
    // Display catering information
    const cateringInfo = document.getElementById('cateringInfo');
    cateringInfo.innerHTML = `
        <div style="display: flex; align-items: center; gap: 16px; margin-bottom: 8px;">
            <div><strong>Minimum Order:</strong> ${event.catering.settings.minOrderQty || 10} servings</div>
            <div><strong>Advance Booking:</strong> ${event.catering.settings.advanceBookingHours || 24} hours required</div>
        </div>
        ${event.catering.settings.instructions ? `<p><strong>Special Instructions:</strong> ${event.catering.settings.instructions}</p>` : ''}
    `;
    
    // Create catering menu
    const cateringMenu = document.getElementById('cateringMenu');
    cateringMenu.innerHTML = event.catering.categories.map(category => 
        createCateringOption(category)
    ).join('');
    
    // Initialize catering state
    event.catering.categories.forEach(category => {
        bookingState.selectedCatering[category.name] = { 
            quantity: 0, 
            price: category.pricePerPerson,
            type: category.type || 'mixed'
        };
    });
}

// Create catering option HTML
function createCateringOption(category) {
    const safeId = category.name.replace(/\s+/g, '_');
    
    return `
        <div class="catering-item" id="catering_${safeId}">
            <div class="catering-header">
                <div class="catering-name">${category.name}</div>
                <div class="catering-type ${category.type || 'mixed'}">${category.type || 'Mixed'}</div>
            </div>
            
            <div class="catering-price">₹${category.pricePerPerson.toLocaleString('en-IN')} per person</div>
            
            <div class="catering-description">
                ${category.description || 'Delicious catering option for your event'}
            </div>
            
            <div class="quantity-selector">
                <span>Servings:</span>
                <div class="quantity-controls">
                    <button class="qty-btn" onclick="updateCateringQuantity('${category.name}', -1)">−</button>
                    <div class="qty-display" id="catering_qty_${safeId}">0</div>
                    <button class="qty-btn" onclick="updateCateringQuantity('${category.name}', 1)">+</button>
                </div>
                <span class="subtotal">Subtotal: ₹<span id="catering_subtotal_${safeId}">0</span></span>
            </div>
        </div>
    `;
}

// Initialize quantity selectors
function initializeQuantitySelectors() {
    // Set all quantities to 0 initially
    Object.keys(bookingState.selectedTickets).forEach(type => {
        updateTicketQuantity(type, 0, true);
    });
    
    Object.keys(bookingState.selectedCatering).forEach(category => {
        updateCateringQuantity(category, 0, true);
    });
    
    updateTotals();
}

// Update ticket quantity
function updateTicketQuantity(type, change, reset = false) {
    const ticketData = bookingState.selectedTickets[type];
    if (!ticketData) return;
    
    const currentQty = reset ? 0 : ticketData.quantity;
    const newQty = Math.max(0, Math.min(APP_CONFIG.maxTicketsPerType, currentQty + change));
    
    if (newQty !== currentQty) {
        ticketData.quantity = newQty;
        
        // Update UI
        const qtyDisplay = document.getElementById(`qty_${type}`);
        const subtotalDisplay = document.getElementById(`subtotal_${type}`);
        const ticketOption = document.getElementById(`ticket_${type}`);
        
        if (qtyDisplay) qtyDisplay.textContent = newQty;
        if (subtotalDisplay) {
            const subtotal = newQty * ticketData.price;
            subtotalDisplay.textContent = subtotal.toLocaleString('en-IN');
        }
        
        // Update ticket option styling
        if (ticketOption) {
            if (newQty > 0) {
                ticketOption.classList.add('selected');
            } else {
                ticketOption.classList.remove('selected');
            }
        }
        
        updateTotals();
    }
}

// Update catering quantity
function updateCateringQuantity(categoryName, change, reset = false) {
    const cateringData = bookingState.selectedCatering[categoryName];
    if (!cateringData) return;
    
    const currentQty = reset ? 0 : cateringData.quantity;
    const newQty = Math.max(0, Math.min(APP_CONFIG.maxCateringQuantity, currentQty + change));
    
    if (newQty !== currentQty) {
        cateringData.quantity = newQty;
        
        const safeId = categoryName.replace(/\s+/g, '_');
        const qtyDisplay = document.getElementById(`catering_qty_${safeId}`);
        const subtotalDisplay = document.getElementById(`catering_subtotal_${safeId}`);
        const cateringItem = document.getElementById(`catering_${safeId}`);
        
        if (qtyDisplay) qtyDisplay.textContent = newQty;
        if (subtotalDisplay) {
            const subtotal = newQty * cateringData.price;
            subtotalDisplay.textContent = subtotal.toLocaleString('en-IN');
        }
        
        // Update catering item styling
        if (cateringItem) {
            if (newQty > 0) {
                cateringItem.classList.add('selected');
            } else {
                cateringItem.classList.remove('selected');
            }
        }
        
        updateTotals();
    }
}

// Update all totals and summary
function updateTotals() {
    let ticketsTotal = 0;
    let cateringTotal = 0;
    
    // Calculate ticket totals
    Object.values(bookingState.selectedTickets).forEach(ticket => {
        ticketsTotal += ticket.quantity * ticket.price;
    });
    
    // Calculate catering totals
    Object.values(bookingState.selectedCatering).forEach(catering => {
        cateringTotal += catering.quantity * catering.price;
    });
    
    const subtotal = ticketsTotal + cateringTotal;
    const convenienceFee = Math.round(subtotal * APP_CONFIG.convenienceFeePercentage / 100);
    const finalTotal = subtotal + convenienceFee;
    
    // Update state
    bookingState.totals = {
        tickets: ticketsTotal,
        catering: cateringTotal,
        convenience: convenienceFee,
        discount: 0,
        final: finalTotal
    };
    
    // Update UI
    document.getElementById('ticketsSubtotal').textContent = `₹${ticketsTotal.toLocaleString('en-IN')}`;
    document.getElementById('cateringSubtotal').textContent = `₹${cateringTotal.toLocaleString('en-IN')}`;
    document.getElementById('convenienceFee').textContent = `₹${convenienceFee.toLocaleString('en-IN')}`;
    document.getElementById('totalAmount').textContent = `₹${finalTotal.toLocaleString('en-IN')}`;
    
    // Update booking summary
    updateBookingSummary();
    
    // Enable/disable proceed button
    const proceedBtn = document.getElementById('proceedBtn');
    proceedBtn.disabled = finalTotal === 0;
}

// Update booking summary sidebar
function updateBookingSummary() {
    const ticketSummary = document.getElementById('ticketSummary');
    const cateringSummary = document.getElementById('cateringSummary');
    const cateringSummarySection = document.getElementById('cateringSummarySection');
    
    // Update ticket summary
    const selectedTickets = Object.entries(bookingState.selectedTickets)
        .filter(([_, ticket]) => ticket.quantity > 0);
    
    if (selectedTickets.length > 0) {
        ticketSummary.innerHTML = selectedTickets.map(([type, ticket]) => `
            <div class="summary-item">
                <span>${formatTicketType(type)} × ${ticket.quantity}</span>
                <span>₹${(ticket.quantity * ticket.price).toLocaleString('en-IN')}</span>
            </div>
        `).join('');
    } else {
        ticketSummary.innerHTML = '<p class="empty-state">No tickets selected</p>';
    }
    
    // Update catering summary
    const selectedCatering = Object.entries(bookingState.selectedCatering)
        .filter(([_, catering]) => catering.quantity > 0);
    
    if (selectedCatering.length > 0) {
        cateringSummary.innerHTML = selectedCatering.map(([name, catering]) => `
            <div class="summary-item">
                <span>${name} × ${catering.quantity}</span>
                <span>₹${(catering.quantity * catering.price).toLocaleString('en-IN')}</span>
            </div>
        `).join('');
        cateringSummarySection.style.display = 'block';
    } else {
        cateringSummary.innerHTML = '<p class="empty-state">No catering selected</p>';
        cateringSummarySection.style.display = 'none';
    }
}

// Format ticket type for display
function formatTicketType(type) {
    const typeMap = {
        'regular': 'General Admission',
        'vip': 'VIP Experience',
        'earlyBird': 'Early Bird Special'
    };
    return typeMap[type] || type.charAt(0).toUpperCase() + type.slice(1);
}

// Proceed to payment
async function proceedToPayment() {
    if (bookingState.bookingInProgress) return;
    
    try {
        // Validate selections
        if (bookingState.totals.final === 0) {
            showError('Please select at least one ticket to proceed.');
            return;
        }
        
        // Validate customer form
        if (!validateCustomerForm()) {
            return;
        }
        
        bookingState.bookingInProgress = true;
        showLoading('Processing your booking...');
        
        // Collect customer information
        collectCustomerInfo();
        
        // Create booking data
        const bookingData = createBookingData();
        
        // Process payment
        await processRazorpayPayment(bookingData);
        
    } catch (error) {
        console.error('Error processing payment:', error);
        showError('Payment processing failed. Please try again.');
        bookingState.bookingInProgress = false;
        hideLoading();
    }
}

// Validate customer form
function validateCustomerForm() {
    const form = document.getElementById('customerForm');
    const firstName = document.getElementById('firstName').value.trim();
    const lastName = document.getElementById('lastName').value.trim();
    const email = document.getElementById('email').value.trim();
    const phone = document.getElementById('phone').value.trim();
    
    if (!firstName || !lastName || !email || !phone) {
        showError('Please fill in all required fields.');
        return false;
    }
    
    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        showError('Please enter a valid email address.');
        return false;
    }
    
    // Validate phone format
    const phoneRegex = /^[0-9]{10}$/;
    if (!phoneRegex.test(phone)) {
        showError('Please enter a valid 10-digit phone number.');
        return false;
    }
    
    return true;
}

// Collect customer information
function collectCustomerInfo() {
    bookingState.customerInfo = {
        firstName: document.getElementById('firstName').value.trim(),
        lastName: document.getElementById('lastName').value.trim(),
        email: document.getElementById('email').value.trim(),
        phone: document.getElementById('phone').value.trim(),
        age: document.getElementById('age').value,
        city: document.getElementById('city').value.trim(),
        newsletter: document.getElementById('newsletter').checked
    };
}

// Create comprehensive booking data
function createBookingData() {
    const event = bookingState.currentEvent;
    const customer = bookingState.customerInfo;
    const totals = bookingState.totals;
    
    return {
        // Booking identification
        bookingId: generateBookingId(),
        status: 'pending',
        
        // Event information
        event: {
            id: event.id,
            title: event.title,
            date: event.eventDate,
            time: event.eventTime,
            venue: event.venue,
            type: event.type
        },
        
        // Customer information
        customer: {
            name: `${customer.firstName} ${customer.lastName}`,
            email: customer.email,
            phone: customer.phone,
            age: customer.age,
            city: customer.city,
            newsletter: customer.newsletter
        },
        
        // Booking details
        tickets: Object.fromEntries(
            Object.entries(bookingState.selectedTickets)
                .filter(([_, ticket]) => ticket.quantity > 0)
        ),
        
        catering: Object.fromEntries(
            Object.entries(bookingState.selectedCatering)
                .filter(([_, catering]) => catering.quantity > 0)
        ),
        
        // Pricing
        pricing: {
            ticketsSubtotal: totals.tickets,
            cateringSubtotal: totals.catering,
            convenienceFee: totals.convenience,
            discount: totals.discount,
            totalAmount: totals.final
        },
        
        // Metadata
        bookingDate: new Date().toISOString(),
        source: 'website',
        userAgent: navigator.userAgent
    };
}

// Generate unique booking ID
function generateBookingId() {
    const timestamp = Date.now();
    const random = Math.random().toString(36).substring(2, 8).toUpperCase();
    return `BKG${timestamp}${random}`;
}

// Process Razorpay payment
// Process Razorpay payment - CORRECTED VERSION
async function processRazorpayPayment(bookingData) {
    try {
        showLoading('Creating payment order...');
        
        const amount = bookingData.pricing.totalAmount;
        
        // Validate minimum amount (₹1 = 100 paisa)
        if (amount < 1) {
            throw new Error('Minimum payment amount is ₹1');
        }
        
        // Create order (simplified for frontend-only implementation)
        const order = await createRazorpayOrder(amount, bookingData.bookingId, bookingData.customer);
        
        hideLoading();
        
        // Configure Razorpay options - CORRECTED
        const options = {
            key: RAZORPAY_CONFIG.key, // Your test key
            amount: Math.round(amount * 100), // Ensure integer paisa
            currency: 'INR',
            name: 'Grand Royal Hotel',
            description: `Event: ${bookingData.event.title}`,
            image: bookingState.currentEvent.posterUrl || '',
            
            // ⚠️ REMOVE order_id for frontend-only implementation
            // order_id: order.id, // Comment this out for now
            
            prefill: {
                name: bookingData.customer.name,
                email: bookingData.customer.email,
                contact: bookingData.customer.phone
            },
            
            notes: {
                bookingId: bookingData.bookingId,
                eventId: bookingData.event.id,
                eventTitle: bookingData.event.title
            },
            
            theme: {
                color: '#e50914'
            },
            
            handler: function(response) {
                // Payment success
                handlePaymentSuccess(response, bookingData);
            },
            
            modal: {
                ondismiss: function() {
                    console.log('Payment cancelled by user');
                    bookingState.bookingInProgress = false;
                    hideLoading();
                }
            }
        };
        
        console.log('Opening Razorpay with options:', options);
        
        const razorpay = new Razorpay(options);
        razorpay.open();
        
    } catch (error) {
        console.error('Error processing payment:', error);
        hideLoading();
        showError('Payment initialization failed: ' + error.message);
        bookingState.bookingInProgress = false;
    }
}


// Handle successful payment
// Handle successful payment - UPDATED
async function handlePaymentSuccess(paymentResponse, bookingData) {
    try {
        showLoading('Confirming your booking...');
        console.log('Payment successful:', paymentResponse);

        const finalBookingData = {
            ...bookingData,
            status: 'confirmed',
            payment: {
                id: paymentResponse.razorpay_payment_id,
                signature: paymentResponse.razorpay_signature || '',
                method: 'razorpay',
                timestamp: new Date().toISOString(),
                amount: bookingData.pricing.totalAmount * 100
            },
            confirmedAt: firebase.firestore.FieldValue.serverTimestamp()
        };

        // Save booking to Firestore
        await db.collection('bookings').doc(bookingData.bookingId).set(finalBookingData);
        
        // Generate and send PDF ticket email
        showLoading('Sending your ticket...');
        await sendTicketEmail(finalBookingData);
        
        console.log('Booking saved and email sent successfully');
        hideLoading();
        showBookingConfirmation(finalBookingData);
        
        bookingState.bookingInProgress = false;
    } catch (error) {
        console.error('Error confirming booking:', error);
        showError(`Booking confirmation failed. Please save this payment ID: ${paymentResponse.razorpay_payment_id} and contact support.`);
        hideLoading();
        bookingState.bookingInProgress = false;
    }
}
async function sendTicketEmail(bookingData) {
    try {
        console.log('Generating PDF ticket...');
        const pdfBase64 = await generateTicketPDF(bookingData);
        
        if (!pdfBase64) {
            throw new Error('Failed to generate PDF ticket');
        }
        
        console.log('PDF generated, preparing email...');
        
        // Prepare email data for Firebase Trigger Email extension
        const emailData = {
            to: [bookingData.customer.email],
            message: {
                subject: `🎫 Your Ticket for ${bookingData.event.title} - Booking ${bookingData.bookingId}`,
                html: createEmailTemplate(bookingData),
                attachments: [
                    {
                        filename: `Ticket_${bookingData.bookingId}.pdf`,
                        content: pdfBase64,
                        encoding: 'base64',
                        contentType: 'application/pdf'
                    }
                ]
            }
        };
        
        // Add to Firestore mail collection to trigger email
        await db.collection('mail').add(emailData);
        
        console.log('Email queued successfully');
        showSuccess('📧 Ticket sent to your email!');
        
    } catch (error) {
        console.error('Error sending ticket email:', error);
        showError('Ticket email could not be sent. You can download your ticket from this page.');
    }
}
function createEmailTemplate(bookingData) {
    return `
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="UTF-8">
            <title>Your Event Ticket</title>
        </head>
        <body style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 12px;">
                <h1>🎫 Your Ticket is Ready!</h1>
                <h2>Kaveri Hotel & Events</h2>
            </div>
            
            <div style="padding: 30px; background: #f9f9f9; margin: 20px 0; border-radius: 8px;">
                <h3>Hello ${bookingData.customer.name}!</h3>
                <p>Your booking for <strong>${bookingData.event.title}</strong> has been confirmed and your PDF ticket is attached.</p>
                
                <h4>📅 Event Details:</h4>
                <ul>
                    <li><strong>Event:</strong> ${bookingData.event.title}</li>
                    <li><strong>Date:</strong> ${new Date(bookingData.event.date).toLocaleDateString('en-IN')}</li>
                    <li><strong>Time:</strong> ${bookingData.event.time || 'TBA'}</li>
                    <li><strong>Venue:</strong> ${getVenueName(bookingData.event.venue)}</li>
                </ul>
                
                <h4>🎟️ Booking Details:</h4>
                <ul>
                    <li><strong>Booking ID:</strong> ${bookingData.bookingId}</li>
                    <li><strong>Total Amount:</strong> ₹${bookingData.pricing.totalAmount.toLocaleString('en-IN')}</li>
                    <li><strong>Payment ID:</strong> ${bookingData.payment.id}</li>
                </ul>
                
                <div style="background: #e8f4f8; padding: 15px; border-radius: 6px; margin: 20px 0;">
                    <p><strong>📱 Important Instructions:</strong></p>
                    <ul>
                        <li>Your PDF ticket is attached to this email</li>
                        <li>Show the QR code on your ticket at entry</li>
                        <li>Arrive 30 minutes before the event</li>
                        <li>Bring a valid ID for verification</li>
                    </ul>
                </div>
                
                <p style="text-align: center; font-size: 18px; color: #667eea; font-weight: bold;">See you there! 🎉</p>
            </div>
            
            <div style="text-align: center; color: #666; font-size: 14px;">
                <p>© ${new Date().getFullYear()} Kaveri Hotel & Events</p>
                <p>📧 kaveri@spoonfeed.com</p>
            </div>
        </body>
        </html>
    `;
}
async function generateTicketPDF(bookingData) {
    return new Promise(async (resolve) => {
        try {
            const qrData = {
                bookingId: bookingData.bookingId,
                eventId: bookingData.event.id,
                customerName: bookingData.customer.name,
                verification: btoa(bookingData.bookingId + bookingData.event.id)
            };
            
            // Create temporary div for QR code generation
            const tempDiv = document.createElement('div');
            tempDiv.style.display = 'none';
            tempDiv.style.position = 'absolute';
            tempDiv.style.top = '-9999px';
            document.body.appendChild(tempDiv);
            
            // Generate QR code using qrcodejs
            const qrcode = new QRCode(tempDiv, {
                text: JSON.stringify(qrData),
                width: 200,
                height: 200,
                colorDark: '#000000',
                colorLight: '#ffffff',
                correctLevel: QRCode.CorrectLevel.M
            });
            
            // Wait for QR code generation and get the data URL
            setTimeout(() => {
                try {
                    let qrDataUrl = null;
                    
                    // Try to get from canvas first (preferred method)
                    const canvas = tempDiv.querySelector('canvas');
                    if (canvas) {
                        qrDataUrl = canvas.toDataURL('image/png');
                        console.log('Got QR code from canvas');
                    } else {
                        // Fallback: get from img element
                        const img = tempDiv.querySelector('img');
                        if (img && img.src && img.src.startsWith('data:')) {
                            qrDataUrl = img.src;
                            console.log('Got QR code from img element');
                        } else {
                            console.error('No valid QR code element found');
                            // Clean up and resolve with null
                            document.body.removeChild(tempDiv);
                            resolve(null);
                            return;
                        }
                    }
                    
                    // Clean up temporary div
                    document.body.removeChild(tempDiv);
                    
                    if (!qrDataUrl) {
                        console.error('Failed to get QR code data URL');
                        resolve(null);
                        return;
                    }
                    
                    // Continue with PDF generation
                    const { jsPDF } = window.jspdf;
                    const pdf = new jsPDF('p', 'mm', 'a4');
                    
                    // Header with gradient effect (simulated with rectangle)
                    pdf.setFillColor(102, 126, 234);
                    pdf.rect(0, 0, 210, 40, 'F');
                    
                    pdf.setTextColor(255, 255, 255);
                    pdf.setFontSize(24);
                    pdf.setFont('helvetica', 'bold');
                    pdf.text('🎫 EVENT TICKET', 105, 15, { align: 'center' });
                    
                    pdf.setFontSize(16);
                    pdf.text('Kaveri Hotel & Events', 105, 25, { align: 'center' });
                    
                    pdf.setFontSize(12);
                    pdf.text('Premium Event Experience', 105, 32, { align: 'center' });
                    
                    // Reset text color for content
                    pdf.setTextColor(0, 0, 0);
                    let yPos = 55;
                    
                    // Event details section
                    pdf.setFontSize(16);
                    pdf.setFont('helvetica', 'bold');
                    pdf.text('📅 EVENT DETAILS', 20, yPos);
                    pdf.setLineWidth(0.5);
                    pdf.line(20, yPos + 2, 190, yPos + 2);
                    
                    yPos += 12;
                    pdf.setFontSize(11);
                    pdf.setFont('helvetica', 'normal');
                    
                    const eventDetails = [
                        `Event: ${bookingData.event.title}`,
                        `Date: ${new Date(bookingData.event.date).toLocaleDateString('en-IN')}`,
                        `Time: ${bookingData.event.time || 'TBA'}`,
                        `Venue: ${getVenueName(bookingData.event.venue)}`,
                        `Booking ID: ${bookingData.bookingId}`
                    ];
                    
                    eventDetails.forEach(detail => {
                        pdf.text(detail, 20, yPos);
                        yPos += 6;
                    });
                    
                    yPos += 8;
                    
                    // Customer info section
                    pdf.setFontSize(16);
                    pdf.setFont('helvetica', 'bold');
                    pdf.text('👤 CUSTOMER INFO', 20, yPos);
                    pdf.line(20, yPos + 2, 190, yPos + 2);
                    
                    yPos += 12;
                    pdf.setFontSize(11);
                    pdf.setFont('helvetica', 'normal');
                    
                    pdf.text(`Name: ${bookingData.customer.name}`, 20, yPos);
                    yPos += 6;
                    pdf.text(`Email: ${bookingData.customer.email}`, 20, yPos);
                    yPos += 6;
                    pdf.text(`Phone: ${bookingData.customer.phone}`, 20, yPos);
                    yPos += 12;
                    
                    // Tickets section
                    pdf.setFontSize(16);
                    pdf.setFont('helvetica', 'bold');
                    pdf.text('🎟️ TICKETS', 20, yPos);
                    pdf.line(20, yPos + 2, 190, yPos + 2);
                    
                    yPos += 12;
                    pdf.setFontSize(11);
                    pdf.setFont('helvetica', 'normal');
                    
                    Object.entries(bookingData.tickets).forEach(([type, ticket]) => {
                        pdf.text(`${formatTicketType(type)}: ${ticket.quantity} × ₹${ticket.price.toLocaleString('en-IN')}`, 20, yPos);
                        yPos += 6;
                    });
                    
                    // Catering section (if any)
                    if (Object.keys(bookingData.catering).length > 0) {
                        yPos += 6;
                        pdf.setFontSize(16);
                        pdf.setFont('helvetica', 'bold');
                        pdf.text('🍽️ CATERING', 20, yPos);
                        pdf.line(20, yPos + 2, 190, yPos + 2);
                        
                        yPos += 12;
                        pdf.setFontSize(11);
                        pdf.setFont('helvetica', 'normal');
                        
                        Object.entries(bookingData.catering).forEach(([name, catering]) => {
                            pdf.text(`${name}: ${catering.quantity} servings × ₹${catering.price.toLocaleString('en-IN')}`, 20, yPos);
                            yPos += 6;
                        });
                    }
                    
                    yPos += 8;
                    
                    // Payment summary
                    pdf.setFontSize(16);
                    pdf.setFont('helvetica', 'bold');
                    pdf.text('💰 PAYMENT', 20, yPos);
                    pdf.line(20, yPos + 2, 190, yPos + 2);
                    
                    yPos += 12;
                    pdf.setFontSize(12);
                    pdf.setFont('helvetica', 'bold');
                    pdf.setTextColor(102, 126, 234);
                    pdf.text(`Total Paid: ₹${bookingData.pricing.totalAmount.toLocaleString('en-IN')}`, 20, yPos);
                    pdf.setTextColor(0, 0, 0);
                    
                    yPos += 8;
                    pdf.setFontSize(10);
                    pdf.setFont('helvetica', 'normal');
                    pdf.text(`Payment ID: ${bookingData.payment.id}`, 20, yPos);
                    
                    yPos += 15;
                    
                    // QR Code section
                    pdf.setFontSize(16);
                    pdf.setFont('helvetica', 'bold');
                    pdf.text('📱 SCAN FOR ENTRY', 105, yPos, { align: 'center' });
                    yPos += 8;
                    
                    // Add QR code image (centered)
                    pdf.addImage(qrDataUrl, 'PNG', 80, yPos, 50, 50);
                    yPos += 55;
                    
                    // Instructions
                    pdf.setFontSize(10);
                    pdf.setFont('helvetica', 'normal');
                    pdf.setTextColor(102, 102, 102);
                    pdf.text('Present this QR code at the venue entrance', 105, yPos, { align: 'center' });
                    
                    yPos += 15;
                    
                    // Footer with important info
                    pdf.setFontSize(12);
                    pdf.setFont('helvetica', 'bold');
                    pdf.setTextColor(0, 0, 0);
                    pdf.text('⚠️ IMPORTANT INSTRUCTIONS', 105, yPos, { align: 'center' });
                    
                    yPos += 8;
                    pdf.setFontSize(9);
                    pdf.setFont('helvetica', 'normal');
                    
                    const instructions = [
                        '• Arrive 30 minutes before the event start time',
                        '• Bring a valid government-issued photo ID',
                        '• Show this QR code at the entrance for quick entry',
                        '• No outside food or beverages allowed',
                        '• Contact support: kaveri@spoonfeed.com for any queries'
                    ];
                    
                    instructions.forEach(instruction => {
                        pdf.text(instruction, 105, yPos, { align: 'center' });
                        yPos += 5;
                    });
                    
                    // Bottom border
                    yPos += 5;
                    pdf.setFillColor(102, 126, 234);
                    pdf.rect(0, yPos, 210, 5, 'F');
                    
                    // Convert PDF to base64
                    const pdfBase64 = pdf.output('datauristring').split(',')[1];
                    console.log('PDF generated successfully');
                    resolve(pdfBase64);
                    
                } catch (error) {
                    console.error('Error in PDF generation timeout:', error);
                    // Clean up if error occurs
                    if (document.body.contains(tempDiv)) {
                        document.body.removeChild(tempDiv);
                    }
                    resolve(null);
                }
                
            }, 1000); // Increased timeout to 1 second for more reliable QR generation
            
        } catch (error) {
            console.error('Error generating PDF:', error);
            resolve(null);
        }
    });
}
function getVenueName(venue) {
    const venues = {
        'hall1': 'Grand Banquet Hall 1 (150 capacity)',
        'hall2': 'Royal Celebration Hall 2 (200 capacity)', 
        'garden': 'Enchanted Garden (300 capacity)'
    };
    return venues[venue] || venue || 'Venue TBA';
}
// Show booking confirmation modal
function showBookingConfirmation(bookingData) {
    // Populate confirmation details
    document.getElementById('confirmBookingId').textContent = bookingData.bookingId;
    document.getElementById('confirmEventTitle').textContent = bookingData.event.title;
    document.getElementById('confirmEventDate').textContent = new Date(bookingData.event.date).toLocaleDateString('en-IN');
    
    const venues = {
        'hall1': 'Grand Banquet Hall 1',
        'hall2': 'Royal Celebration Hall 2',
        'garden': 'Enchanted Garden'
    };
    document.getElementById('confirmVenue').textContent = venues[bookingData.event.venue] || bookingData.event.venue;
    
    // Generate QR code
    generateQRCode(bookingData);
    
    // Store booking data globally for download/share
    window.currentBookingData = bookingData;
    
    // Show success modal
    document.getElementById('successModal').style.display = 'flex';
}

// Generate QR code for booking
// Generate enhanced QR code with detailed ticket information
function generateQRCode(bookingData) {
    // Create simple, reliable QR data structure
    const qrData = {
        bookingId: bookingData.bookingId,
        eventId: bookingData.event.id,
        customerName: bookingData.customer.name,
        verification: btoa(bookingData.bookingId + bookingData.event.id),
        // Include essential ticket info for scanner display
        ticketInfo: {
            totalTickets: Object.values(bookingData.tickets).reduce((sum, ticket) => sum + ticket.quantity, 0),
            eventTitle: bookingData.event.title,
            eventDate: bookingData.event.date,
            venue: bookingData.event.venue
        }
    };

    console.log('Generating QR Code with data:', qrData);

    // Generate QR code with proper error correction
    const qrContainer = document.getElementById('qrCodeContainer');
    qrContainer.innerHTML = '';

    try {
        new QRCode(qrContainer, {
            text: JSON.stringify(qrData),
            width: 200,
            height: 200,
            colorDark: "#000000",
            colorLight: "#ffffff",
            correctLevel: QRCode.CorrectLevel.M // Medium error correction
        });
        
        console.log('QR Code generated successfully');
    } catch (error) {
        console.error('QR Code generation failed:', error);
        qrContainer.innerHTML = '<p style="color: red;">QR Code generation failed</p>';
    }
}


// Download ticket
async function downloadTicket() {
    if (!window.currentBookingData) return;
    
    const booking = window.currentBookingData;
    
    try {
        showLoading('Generating your ticket...');
        
        // Generate PDF ticket with enhanced styling and branding
        const pdfBase64 = await generateEnhancedTicketPDF(booking);
        
        if (!pdfBase64) {
            throw new Error('Failed to generate PDF ticket');
        }
        
        // Convert base64 to blob and download
        const byteCharacters = atob(pdfBase64);
        const byteNumbers = new Array(byteCharacters.length);
        for (let i = 0; i < byteCharacters.length; i++) {
            byteNumbers[i] = byteCharacters.charCodeAt(i);
        }
        const byteArray = new Uint8Array(byteNumbers);
        const blob = new Blob([byteArray], { type: 'application/pdf' });
        
        // Create download link
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `KaveriHotel_Ticket_${booking.bookingId}.pdf`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        hideLoading();
        showSuccess('Ticket downloaded successfully!');
        
    } catch (error) {
        console.error('Error downloading ticket:', error);
        hideLoading();
        showError('Failed to download ticket. Please try again.');
    }
}
async function generateEnhancedTicketPDF(bookingData) {
    return new Promise(async (resolve) => {
        try {
            // First generate the QR code
            const qrData = {
                bookingId: bookingData.bookingId,
                eventId: bookingData.event.id,
                customerName: bookingData.customer.name,
                verification: btoa(bookingData.bookingId + bookingData.event.id),
                ticketInfo: {
                    totalTickets: Object.values(bookingData.tickets).reduce((sum, ticket) => sum + ticket.quantity, 0),
                    eventTitle: bookingData.event.title,
                    eventDate: bookingData.event.date,
                    venue: bookingData.event.venue
                }
            };
            
            // Create temporary div for QR code generation
            const tempDiv = document.createElement('div');
            tempDiv.style.display = 'none';
            tempDiv.style.position = 'absolute';
            tempDiv.style.top = '-9999px';
            document.body.appendChild(tempDiv);
            
            // Generate QR code
            const qrcode = new QRCode(tempDiv, {
                text: JSON.stringify(qrData),
                width: 300,
                height: 300,
                colorDark: '#000000',
                colorLight: '#ffffff',
                correctLevel: QRCode.CorrectLevel.M
            });
            
            // Wait for QR code generation
            setTimeout(() => {
                try {
                    let qrDataUrl = null;
                    
                    const canvas = tempDiv.querySelector('canvas');
                    if (canvas) {
                        qrDataUrl = canvas.toDataURL('image/png');
                    } else {
                        const img = tempDiv.querySelector('img');
                        if (img && img.src && img.src.startsWith('data:')) {
                            qrDataUrl = img.src;
                        }
                    }
                    
                    // Clean up temporary div
                    document.body.removeChild(tempDiv);
                    
                    if (!qrDataUrl) {
                        console.error('Failed to get QR code data URL');
                        resolve(null);
                        return;
                    }
                    
                    // Create enhanced PDF with beautiful design
                    const { jsPDF } = window.jspdf;
                    const pdf = new jsPDF('p', 'mm', 'a4');
                    
                    // HEADER SECTION WITH RESTAURANT BRANDING
                    // Gradient background simulation with multiple rectangles
                    pdf.setFillColor(139, 69, 19); // Dark brown
                    pdf.rect(0, 0, 210, 50, 'F');
                    
                    pdf.setFillColor(160, 82, 45); // Lighter brown
                    pdf.rect(0, 35, 210, 15, 'F');
                    
                    // Restaurant Logo Area (placeholder - you can add actual logo)
                    pdf.setFillColor(255, 255, 255);
                    pdf.roundedRect(15, 10, 30, 30, 3, 3, 'F');
                    pdf.setTextColor(139, 69, 19);
                    pdf.setFontSize(10);
                    pdf.setFont('helvetica', 'bold');
                    pdf.text('KAVERI', 30, 22, { align: 'center' });
                    pdf.text('HOTEL', 30, 27, { align: 'center' });
                    pdf.text('& EVENTS', 30, 32, { align: 'center' });
                    
                    // Main Header Text
                    pdf.setTextColor(255, 215, 0); // Gold color
                    pdf.setFontSize(28);
                    pdf.setFont('helvetica', 'bold');
                    pdf.text('EVENT TICKET', 105, 20, { align: 'center' });
                    
                    pdf.setTextColor(255, 255, 255);
                    pdf.setFontSize(16);
                    pdf.text('Premium Dining & Event Experience', 105, 30, { align: 'center' });
                    
                    pdf.setFontSize(12);
                    pdf.text('Korba, Chhattisgarh | Since 1995', 105, 38, { align: 'center' });
                    
                    // Contact info in header
                    pdf.setFontSize(9);
                    pdf.text('kaveri@spoonfeed.com | +91-XXXXXXXXXX', 105, 45, { align: 'center' });
                    
                    // TICKET BORDER AND DESIGN ELEMENTS
                    pdf.setDrawColor(139, 69, 19);
                    pdf.setLineWidth(2);
                    pdf.rect(10, 60, 190, 210, 'S');
                    
                    // Decorative corner elements
                    pdf.setFillColor(255, 215, 0);
                    pdf.circle(20, 70, 3, 'F');
                    pdf.circle(200, 70, 3, 'F');
                    pdf.circle(20, 260, 3, 'F');
                    pdf.circle(200, 260, 3, 'F');
                    
                    let yPos = 80;
                    pdf.setTextColor(0, 0, 0);
                    
                    // BOOKING ID PROMINENTLY DISPLAYED
                    pdf.setFillColor(255, 215, 0);
                    pdf.roundedRect(15, yPos - 5, 180, 15, 2, 2, 'F');
                    pdf.setTextColor(139, 69, 19);
                    pdf.setFontSize(16);
                    pdf.setFont('helvetica', 'bold');
                    pdf.text(`BOOKING ID: ${bookingData.bookingId}`, 105, yPos + 3, { align: 'center' });
                    
                    yPos += 25;
                    pdf.setTextColor(0, 0, 0);
                    
                    // EVENT DETAILS SECTION
                    pdf.setFillColor(245, 245, 245);
                    pdf.roundedRect(15, yPos - 3, 180, 45, 2, 2, 'F');
                    
                    pdf.setFontSize(16);
                    pdf.setFont('helvetica', 'bold');
                    pdf.setTextColor(139, 69, 19);
                    pdf.text('EVENT DETAILS', 25, yPos + 5);
                    
                    // Decorative line
                    pdf.setDrawColor(255, 215, 0);
                    pdf.setLineWidth(1);
                    pdf.line(25, yPos + 8, 185, yPos + 8);
                    
                    yPos += 15;
                    pdf.setFontSize(14);
                    pdf.setFont('helvetica', 'bold');
                    pdf.setTextColor(0, 0, 0);
                    pdf.text(`${bookingData.event.title}`, 25, yPos);
                    
                    yPos += 8;
                    pdf.setFontSize(11);
                    pdf.setFont('helvetica', 'normal');
                    
                    const eventDate = new Date(bookingData.event.date);
                    const eventDetails = [
                        `Date: ${eventDate.toLocaleDateString('en-IN', { 
                            weekday: 'long', 
                            year: 'numeric', 
                            month: 'long', 
                            day: 'numeric' 
                        })}`,
                        `Time: ${bookingData.event.time || 'Time will be announced'}`,
                        `Venue: ${getVenueName(bookingData.event.venue)}`
                    ];
                    
                    eventDetails.forEach(detail => {
                        pdf.text(detail, 25, yPos);
                        yPos += 6;
                    });
                    
                    yPos += 15;
                    
                    // CUSTOMER INFORMATION
                    pdf.setFillColor(245, 245, 245);
                    pdf.roundedRect(15, yPos - 3, 85, 35, 2, 2, 'F');
                    
                    pdf.setFontSize(14);
                    pdf.setFont('helvetica', 'bold');
                    pdf.setTextColor(139, 69, 19);
                    pdf.text('GUEST DETAILS', 25, yPos + 5);
                    
                    pdf.setDrawColor(255, 215, 0);
                    pdf.line(25, yPos + 8, 95, yPos + 8);
                    
                    yPos += 15;
                    pdf.setFontSize(11);
                    pdf.setFont('helvetica', 'normal');
                    pdf.setTextColor(0, 0, 0);
                    
                    const customerDetails = [
                        `${bookingData.customer.name}`,
                        `${bookingData.customer.email}`,
                        `${bookingData.customer.phone}`
                    ];
                    
                    customerDetails.forEach(detail => {
                        pdf.text(detail, 25, yPos);
                        yPos += 6;
                    });
                    
                    // QR CODE SECTION (Right side, aligned with customer info)
                    const qrYPos = yPos - 35;
                    pdf.setFillColor(245, 245, 245);
                    pdf.roundedRect(110, qrYPos - 3, 85, 50, 2, 2, 'F');
                    
                    pdf.setFontSize(14);
                    pdf.setFont('helvetica', 'bold');
                    pdf.setTextColor(139, 69, 19);
                    pdf.text('SCAN FOR ENTRY', 152.5, qrYPos + 5, { align: 'center' });
                    
                    pdf.setDrawColor(255, 215, 0);
                    pdf.line(120, qrYPos + 8, 185, qrYPos + 8);
                    
                    // Add QR code
                    pdf.addImage(qrDataUrl, 'PNG', 130, qrYPos + 12, 35, 35);
                    
                    yPos += 20;
                    
                    // TICKETS & PRICING SECTION
                    pdf.setFillColor(245, 245, 245);
                    const ticketSectionHeight = 15 + (Object.keys(bookingData.tickets).length * 6) + 
                                              (Object.keys(bookingData.catering).length > 0 ? Object.keys(bookingData.catering).length * 6 + 10 : 0) + 20;
                    pdf.roundedRect(15, yPos - 3, 180, ticketSectionHeight, 2, 2, 'F');
                    
                    pdf.setFontSize(14);
                    pdf.setFont('helvetica', 'bold');
                    pdf.setTextColor(139, 69, 19);
                    pdf.text('BOOKING SUMMARY', 25, yPos + 5);
                    
                    pdf.setDrawColor(255, 215, 0);
                    pdf.line(25, yPos + 8, 185, yPos + 8);
                    
                    yPos += 15;
                    pdf.setFontSize(11);
                    pdf.setFont('helvetica', 'normal');
                    pdf.setTextColor(0, 0, 0);
                    
                    // Ticket details
                    pdf.setFont('helvetica', 'bold');
                    pdf.text('TICKETS:', 25, yPos);
                    yPos += 6;
                    pdf.setFont('helvetica', 'normal');
                    
                    Object.entries(bookingData.tickets).forEach(([type, ticket]) => {
                        const ticketLine = `${formatTicketType(type)} × ${ticket.quantity}`;
                        const price = `₹${(ticket.quantity * ticket.price).toLocaleString('en-IN')}`;
                        pdf.text(ticketLine, 30, yPos);
                        pdf.text(price, 170, yPos, { align: 'right' });
                        yPos += 6;
                    });
                    
                    // Catering details if any
                    if (Object.keys(bookingData.catering).length > 0) {
                        yPos += 4;
                        pdf.setFont('helvetica', 'bold');
                        pdf.text('CATERING:', 25, yPos);
                        yPos += 6;
                        pdf.setFont('helvetica', 'normal');
                        
                        Object.entries(bookingData.catering).forEach(([name, catering]) => {
                            const cateringLine = `${name} × ${catering.quantity} servings`;
                            const price = `₹${(catering.quantity * catering.price).toLocaleString('en-IN')}`;
                            pdf.text(cateringLine, 30, yPos);
                            pdf.text(price, 170, yPos, { align: 'right' });
                            yPos += 6;
                        });
                    }
                    
                    // Payment summary
                    yPos += 5;
                    pdf.setDrawColor(139, 69, 19);
                    pdf.line(120, yPos, 185, yPos);
                    yPos += 6;
                    
                    pdf.setFont('helvetica', 'bold');
                    pdf.setFontSize(12);
                    pdf.setTextColor(139, 69, 19);
                    pdf.text('TOTAL PAID:', 25, yPos);
                    pdf.text(`₹${bookingData.pricing.totalAmount.toLocaleString('en-IN')}`, 170, yPos, { align: 'right' });
                    
                    yPos += 8;
                    pdf.setFontSize(9);
                    pdf.setFont('helvetica', 'normal');
                    pdf.setTextColor(0, 0, 0);
                    pdf.text(`Payment ID: ${bookingData.payment.id}`, 25, yPos);
                    
                    yPos += 20;
                    
                    // IMPORTANT INSTRUCTIONS
                    pdf.setFillColor(255, 243, 224); // Light orange background
                    pdf.roundedRect(15, yPos - 3, 180, 45, 2, 2, 'F');
                    
                    pdf.setFontSize(14);
                    pdf.setFont('helvetica', 'bold');
                    pdf.setTextColor(139, 69, 19);
                    pdf.text('⚠️ IMPORTANT INSTRUCTIONS', 105, yPos + 5, { align: 'center' });
                    
                    pdf.setDrawColor(255, 215, 0);
                    pdf.line(25, yPos + 8, 185, yPos + 8);
                    
                    yPos += 15;
                    pdf.setFontSize(10);
                    pdf.setFont('helvetica', 'normal');
                    pdf.setTextColor(0, 0, 0);
                    
                    const instructions = [
                        '• Arrive 30 minutes before event time for smooth entry',
                        '• Bring valid government-issued photo ID for verification', 
                        '• Present this ticket and QR code at the entrance',
                        '• Keep this ticket safe - entry may be denied without it',
                        '• Contact us for queries: kaveri@spoonfeed.com'
                    ];
                    
                    instructions.forEach(instruction => {
                        pdf.text(instruction, 20, yPos);
                        yPos += 5;
                    });
                    
                    // FOOTER WITH BRANDING
                    yPos = 280;
                    pdf.setFillColor(139, 69, 19);
                    pdf.rect(0, yPos, 210, 17, 'F');
                    
                    pdf.setTextColor(255, 215, 0);
                    pdf.setFontSize(12);
                    pdf.setFont('helvetica', 'bold');
                    pdf.text('Thank You for Choosing Kaveri Hotel & Events', 105, yPos + 6, { align: 'center' });
                    
                    pdf.setFontSize(9);
                    pdf.setTextColor(255, 255, 255);
                    pdf.text('www.spoonfeed.shop', 105, yPos + 12, { align: 'center' });
                    
                    // Convert PDF to base64
                    const pdfBase64 = pdf.output('datauristring').split(',')[1];
                    console.log('Enhanced PDF generated successfully');
                    resolve(pdfBase64);
                    
                } catch (error) {
                    console.error('Error in enhanced PDF generation:', error);
                    if (document.body.contains(tempDiv)) {
                        document.body.removeChild(tempDiv);
                    }
                    resolve(null);
                }
                
            }, 1000);
            
        } catch (error) {
            console.error('Error generating enhanced PDF:', error);
            resolve(null);
        }
    });
}
// Share ticket
function shareTicket() {
    if (!window.currentBookingData) return;
    
    const booking = window.currentBookingData;
    const shareText = `🎫 Got my ticket for ${booking.event.title}!
    
📅 ${new Date(booking.event.date).toLocaleDateString('en-IN')}
🎭 ${booking.event.venue}
🎟️ Booking ID: ${booking.bookingId}

See you there! 🎉`;
    
    if (navigator.share && navigator.canShare && navigator.canShare({ text: shareText })) {
        navigator.share({
            title: 'Event Ticket',
            text: shareText,
            url: window.location.origin
        });
    } else {
        // Fallback: copy to clipboard
        navigator.clipboard.writeText(shareText).then(() => {
            showSuccess('Ticket details copied to clipboard!');
        }).catch(() => {
            showError('Unable to share ticket. Please copy the booking ID manually.');
        });
    }
}

// Close modal
function closeModal() {
    document.getElementById('successModal').style.display = 'none';
    // Redirect to home page after successful booking
    setTimeout(() => {
        window.location.href = 'index.html';
    }, 1000);
}

// Go back to events
function goBack() {
    if (bookingState.bookingInProgress) {
        if (confirm('Are you sure you want to leave? Your booking progress will be lost.')) {
            window.location.href = 'index.html';
        }
    } else {
        window.location.href = 'index.html';
    }
}

// Utility functions for UI feedback
function showLoading(message) {
    document.getElementById('loadingText').textContent = message;
    document.getElementById('loadingOverlay').style.display = 'flex';
}

function hideLoading() {
    document.getElementById('loadingOverlay').style.display = 'none';
}

function showError(message) {
    const errorDiv = document.createElement('div');
    errorDiv.className = 'error-message';
    errorDiv.textContent = message;
    
    document.getElementById('errorContainer').appendChild(errorDiv);
    
    // Auto-remove after 5 seconds
    setTimeout(() => {
        errorDiv.remove();
    }, 5000);
}

function showSuccess(message) {
    const successDiv = document.createElement('div');
    successDiv.className = 'error-message';
    successDiv.style.background = 'var(--success-color)';
    successDiv.textContent = message;
    
    document.getElementById('errorContainer').appendChild(successDiv);
    
    // Auto-remove after 3 seconds
    setTimeout(() => {
        successDiv.remove();
    }, 3000);
}

// Initialize progress tracking
function updateProgress(step) {
    document.querySelectorAll('.step').forEach((el, index) => {
        if (index < step) {
            el.classList.add('active');
        } else {
            el.classList.remove('active');
        }
    });
}
// Add this function to your booking script
async function createRazorpayOrder(amount, bookingId, customerInfo) {
    try {
        // Validate minimum amount
        if (amount < 1) {
            throw new Error('Minimum payment amount is ₹1');
        }
        
        console.log('Creating order for amount:', amount, 'INR');
        
        // For frontend-only implementation, we'll simulate order creation
        // In production, this should call your backend API to create a Razorpay order
        
        const orderData = {
            amount: Math.round(amount * 100), // Convert to paisa and ensure integer
            currency: 'INR',
            receipt: bookingId, // Use booking ID as receipt reference
            notes: {
                bookingId: bookingId,
                customerName: customerInfo.name,
                eventId: bookingState.currentEvent.id
            }
        };

        // Simulate API delay
        await new Promise(resolve => setTimeout(resolve, 500));

        console.log('Order created successfully:', orderData);
        
        return {
            id: bookingId, // Using booking ID as order reference for now
            amount: orderData.amount,
            currency: orderData.currency,
            receipt: orderData.receipt
        };
        
    } catch (error) {
        console.error('Error creating Razorpay order:', error);
        throw error;
    }
}
