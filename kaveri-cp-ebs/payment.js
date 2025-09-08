class PaymentHandler {
    constructor() {
        this.bookingData = {};
        this.venueData = {};
        this.customerData = {};
        this.razorpay = null;
        this.totalAmount = 0;
        this.advanceAmount = 0;
        this.remainingAmount = 0;
        this.isAdvancePayment = true;
        
        // *** REPLACE WITH YOUR ACTUAL API KEYS ***
        this.RAZORPAY_KEY_ID = 'rzp_live_RATkuZ2tVqqXSj'; // Your actual Razorpay key
        this.MAILERSEND_API_TOKEN = 'mlsn.7fb324d84a1c3603d4ed9111a934ac823dff279b488120c1e9fd2c1df69fed5c'; // Your actual MailerSend token
        
        console.log('✅ PaymentHandler initialized');
        console.log('🔑 Razorpay Key ID:', this.RAZORPAY_KEY_ID);
        console.log('📧 MailerSend Token:', this.MAILERSEND_API_TOKEN ? 'Set' : 'Missing');
        
        this.init();
    }

    init() {
        this.loadBookingData();
        this.setupEventListeners();
    }

    loadBookingData() {
        const urlParams = new URLSearchParams(window.location.search);
        
        this.bookingData = {
            venueId: urlParams.get('venueId') || sessionStorage.getItem('selectedVenueId'),
            eventDate: urlParams.get('eventDate') || sessionStorage.getItem('eventDate'),
            startTime: urlParams.get('startTime') || sessionStorage.getItem('startTime'),
            duration: parseFloat(urlParams.get('duration') || sessionStorage.getItem('duration')),
            guests: parseInt(urlParams.get('guests') || sessionStorage.getItem('guests')),
            cateringOption: urlParams.get('cateringOption') || sessionStorage.getItem('cateringOption'),
            menuPackageId: urlParams.get('menuPackageId') || sessionStorage.getItem('menuPackageId'),
            totalAmount: parseFloat(urlParams.get('totalAmount') || sessionStorage.getItem('totalAmount'))
        };
        
        console.log('📊 Booking data loaded:', this.bookingData);

        if (!this.bookingData.venueId) {
            console.error('❌ No venue ID found in booking data');
            this.showToast('No booking data found. Redirecting to home...', 'error');
            setTimeout(() => {
                window.location.href = 'index.html';
            }, 2000);
            return;
        }

        this.loadVenueData();
    }

    async loadVenueData() {
        console.log('🏢 Loading venue data for ID:', this.bookingData.venueId);
        
        try {
            const venueDoc = await db.collection('venues').doc(this.bookingData.venueId).get();
            if (venueDoc.exists) {
                this.venueData = { id: venueDoc.id, ...venueDoc.data() };
                console.log('✅ Venue data loaded:', this.venueData);
                this.populateBookingSummary();
            } else {
                console.error('❌ Venue not found with ID:', this.bookingData.venueId);
                this.showToast('Venue not found. Please start your booking again.', 'error');
                setTimeout(() => {
                    window.location.href = 'index.html';
                }, 2000);
            }
        } catch (error) {
            console.error('❌ Error loading venue data:', error);
            this.showToast('Error loading venue details. Please try again.', 'error');
        }
    }

    populateBookingSummary() {
        console.log('📝 Populating booking summary');
        
        // Update venue display
        document.getElementById('selectedVenueName').textContent = this.venueData.name || 'Venue Name';
        const locationSpan = document.querySelector('#selectedVenueLocation span');
        if (locationSpan) {
            locationSpan.textContent = this.venueData.location || 'Location';
        }

        const imageUrl = this.venueData.images && this.venueData.images.length > 0 
            ? this.venueData.images[0].url 
            : 'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=400&h=240&q=80';
        
        const venueImage = document.getElementById('selectedVenueImage');
        if (venueImage) {
            venueImage.src = imageUrl;
            console.log('🖼️ Venue image set:', imageUrl);
        }

        // Update event details
        if (this.bookingData.eventDate) {
            const formattedDate = new Date(this.bookingData.eventDate).toLocaleDateString('en-IN', {
                weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
            });
            document.getElementById('eventDate').textContent = formattedDate;
            console.log('📅 Event date set:', formattedDate);
        }

        document.getElementById('eventTime').textContent = this.formatTime(this.bookingData.startTime);
        document.getElementById('eventDuration').textContent = `${this.bookingData.duration || 0} hours`;
        document.getElementById('eventGuests').textContent = `${this.bookingData.guests || 0} guests`;

        // Hide catering for venue-only bookings
        if (this.bookingData.cateringOption === 'venue-only') {
            const cateringInfo = document.getElementById('cateringInfo');
            if (cateringInfo) {
                cateringInfo.style.display = 'none';
                console.log('🍽️ Catering section hidden (venue-only booking)');
            }
        }

        this.updatePriceBreakdown();
    }

    updatePriceBreakdown() {
        const priceDetails = document.getElementById('priceDetails');
        this.totalAmount = this.bookingData.totalAmount || 0;
        
        let priceHtml = '';
        if (this.bookingData.cateringOption === 'venue-only') {
            priceHtml = `
                <div class="price-row">
                    <span>Venue Rental</span>
                    <span>₹${this.totalAmount.toLocaleString('en-IN')}</span>
                </div>
            `;
        } else {
            priceHtml = `
                <div class="price-row">
                    <span>Catering (${this.bookingData.guests} guests)</span>
                    <span>₹${this.totalAmount.toLocaleString('en-IN')}</span>
                </div>
            `;
        }

        if (priceDetails) {
            priceDetails.innerHTML = priceHtml;
        }

        this.calculateAdvanceAmount();
        
        document.getElementById('totalAmount').textContent = `₹${this.totalAmount.toLocaleString('en-IN')}`;
        document.getElementById('advanceAmount').textContent = `₹${this.advanceAmount.toLocaleString('en-IN')}`;
        document.getElementById('remainingAmount').textContent = `₹${this.remainingAmount.toLocaleString('en-IN')}`;
        
        console.log('💰 Price breakdown updated:', {
            total: this.totalAmount,
            advance: this.advanceAmount,
            remaining: this.remainingAmount,
            amountInPaisa: this.advanceAmount * 100
        });
    }

    calculateAdvanceAmount() {
        this.advanceAmount = Math.round(this.totalAmount * 0.30);
        this.remainingAmount = this.totalAmount - this.advanceAmount;
        
        console.log('🧮 Advance calculation:', {
            'Total Amount': this.totalAmount,
            'Advance (30%)': this.advanceAmount,
            'Remaining': this.remainingAmount,
            'Amount in Paisa': this.advanceAmount * 100
        });
    }

    formatTime(timeStr) {
        if (!timeStr) return 'Time TBD';
        
        try {
            const [hours, minutes] = timeStr.split(':');
            const date = new Date();
            date.setHours(parseInt(hours), parseInt(minutes));
            
            return date.toLocaleTimeString('en-IN', {
                hour: '2-digit', minute: '2-digit', hour12: true
            });
        } catch (error) {
            console.error('⏰ Error formatting time:', error);
            return timeStr;
        }
    }

    setupEventListeners() {
        console.log('🎧 Setting up event listeners');
        
        const payNowBtn = document.getElementById('payNowBtn');
        if (payNowBtn) {
            payNowBtn.addEventListener('click', () => {
                console.log('💳 Pay button clicked');
                this.processPayment();
            });
            console.log('✅ Pay button listener attached');
        } else {
            console.error('❌ Pay button not found');
        }

        this.setupFormValidation();
    }

    setupFormValidation() {
        const requiredFields = ['customerName', 'customerEmail', 'customerPhone'];
        
        requiredFields.forEach(fieldId => {
            const field = document.getElementById(fieldId);
            if (field) {
                field.addEventListener('blur', () => this.validateField(field));
                field.addEventListener('input', () => this.clearFieldError(field));
                console.log(`✅ Validation listeners attached to ${fieldId}`);
            } else {
                console.error(`❌ Field not found: ${fieldId}`);
            }
        });
    }

    validateField(field) {
        const value = field.value.trim();
        let isValid = true;
        let errorMessage = '';

        switch (field.id) {
            case 'customerName':
                isValid = value.length >= 2;
                errorMessage = 'Name must be at least 2 characters long';
                break;
            case 'customerEmail':
                isValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
                errorMessage = 'Please enter a valid email address';
                break;
            case 'customerPhone':
                isValid = /^[6-9]\d{9}$/.test(value);
                errorMessage = 'Please enter a valid 10-digit mobile number';
                break;
        }

        field.classList.toggle('valid', isValid);
        field.classList.toggle('error', !isValid);
        
        const errorDiv = field.parentNode.querySelector('.error-message');
        if (errorDiv) {
            errorDiv.textContent = isValid ? '' : errorMessage;
            errorDiv.style.display = isValid ? 'none' : 'flex';
        }

        console.log(`🔍 Field validation - ${field.id}:`, { value, isValid, errorMessage });
        return isValid;
    }

    clearFieldError(field) {
        field.classList.remove('error');
        const errorDiv = field.parentNode.querySelector('.error-message');
        if (errorDiv) {
            errorDiv.style.display = 'none';
        }
    }

    validateForm() {
        console.log('📋 Validating form');
        
        const requiredFields = ['customerName', 'customerEmail', 'customerPhone'];
        let isValid = true;

        requiredFields.forEach(fieldId => {
            const field = document.getElementById(fieldId);
            if (field && !this.validateField(field)) {
                isValid = false;
            }
        });

        const agreeTerms = document.getElementById('agreeTerms');
        if (agreeTerms && !agreeTerms.checked) {
            this.showToast('Please agree to the terms and conditions', 'error');
            isValid = false;
        }

        console.log('📋 Form validation result:', isValid);
        return isValid;
    }

    collectCustomerData() {
        this.customerData = {
            name: document.getElementById('customerName').value.trim(),
            email: document.getElementById('customerEmail').value.trim(),
            phone: document.getElementById('customerPhone').value.trim(),
            address: document.getElementById('customerAddress')?.value.trim() || '',
            specialRequests: document.getElementById('specialRequests')?.value.trim() || ''
        };
        
        console.log('👤 Customer data collected:', this.customerData);
        return this.customerData;
    }

    // SIMPLIFIED: Frontend-only Razorpay integration
    async processPayment() {
        console.log('🚀 Starting payment process');
        
        if (!this.validateForm()) {
            console.log('❌ Form validation failed');
            this.showToast('Please fill all required fields correctly', 'error');
            return;
        }

        this.collectCustomerData();
        this.showLoading('Initializing payment...');

        try {
            const amountInPaisa = Math.round(this.advanceAmount * 100);
            
            console.log('💳 Payment initialization data:', {
                'Razorpay Key': this.RAZORPAY_KEY_ID,
                'Amount in Rupees': this.advanceAmount,
                'Amount in Paisa': amountInPaisa,
                'Currency': 'INR',
                'Venue Name': this.venueData.name,
                'Customer': this.customerData
            });

            // Validation checks
            if (!this.RAZORPAY_KEY_ID || this.RAZORPAY_KEY_ID === 'rzp_test_XXXXXXXXXX') {
                console.error('❌ Invalid Razorpay Key ID');
                this.showToast('Payment configuration error. Please contact support.', 'error');
                this.hideLoading();
                return;
            }

            if (amountInPaisa <= 0 || !Number.isInteger(amountInPaisa)) {
                console.error('❌ Invalid amount:', amountInPaisa);
                this.showToast('Invalid payment amount. Please contact support.', 'error');
                this.hideLoading();
                return;
            }

            // Generate a unique receipt ID for tracking
            const receiptId = `receipt_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

            const options = {
                key: this.RAZORPAY_KEY_ID,
                amount: amountInPaisa,
                currency: 'INR',
                name: this.venueData.name || 'Event Venue Booking',
                description: `Advance booking payment for ${new Date(this.bookingData.eventDate).toLocaleDateString('en-IN')}`,
                image: this.venueData.images?.[0]?.url || '',
                
                // IMPORTANT: Remove order_id for simple frontend integration
                // order_id is only needed when using backend order creation
                
                prefill: {
                    name: this.customerData.name,
                    email: this.customerData.email,
                    contact: this.customerData.phone
                },
                notes: {
                    venueId: this.bookingData.venueId,
                    eventDate: this.bookingData.eventDate,
                    bookingType: 'advance_payment',
                    customerName: this.customerData.name,
                    receipt: receiptId
                },
                theme: { 
                    color: '#667eea',
                    backdrop_color: 'rgba(0, 0, 0, 0.6)'
                },
                method: {
                    netbanking: true,
                    card: true,
                    upi: true,
                    wallet: true,
                    emi: false,
                    paylater: false
                },
                retry: {
                    enabled: true,
                    max_count: 1
                },
                timeout: 300, // 5 minutes timeout
                remember_customer: false,
                
                handler: (response) => {
                    console.log('✅ Payment successful:', response);
                    this.handlePaymentSuccess(response);
                },
                modal: {
                    ondismiss: () => {
                        console.log('❌ Payment modal dismissed');
                        this.hideLoading();
                        this.showToast('Payment cancelled by user', 'info');
                    },
                    escape: true,
                    backdropclose: false
                }
            };

            console.log('🔧 Razorpay options configured:', options);

            // Check if Razorpay SDK is loaded
            if (typeof Razorpay === 'undefined') {
                console.error('❌ Razorpay SDK not loaded');
                this.showToast('Payment system not loaded. Please refresh the page and try again.', 'error');
                this.hideLoading();
                return;
            }

            // Create Razorpay instance
            this.razorpay = new Razorpay(options);
            console.log('✅ Razorpay instance created');
            
            // Add error handler
            this.razorpay.on('payment.failed', (response) => {
                console.error('❌ Payment failed:', response.error);
                this.hideLoading();
                this.showToast(`Payment failed: ${response.error.description || 'Unknown error'}`, 'error');
            });

            // Open payment modal
            this.razorpay.open();
            console.log('✅ Razorpay modal opened');
            this.hideLoading();

        } catch (error) {
            console.error('❌ Payment initialization error:', error);
            this.hideLoading();
            this.showToast('Payment initialization failed. Please try again.', 'error');
        }
    }

    async handlePaymentSuccess(paymentResponse) {
        console.log('🎉 Payment success handler called');
        this.showLoading('Confirming your booking...');

        try {
            const bookingId = this.generateBookingId();
            console.log('📝 Generated booking ID:', bookingId);

            const bookingData = {
                id: bookingId,
                venueId: this.bookingData.venueId,
                venueName: this.venueData.name,
                venueLocation: this.venueData.location,
                customer: this.customerData,
                eventDetails: {
                    date: this.bookingData.eventDate,
                    startTime: this.bookingData.startTime,
                    duration: this.bookingData.duration,
                    guests: this.bookingData.guests,
                    cateringOption: this.bookingData.cateringOption,
                    menuPackageId: this.bookingData.menuPackageId
                },
                payment: {
                    razorpayPaymentId: paymentResponse.razorpay_payment_id,
                    razorpayOrderId: paymentResponse.razorpay_order_id || null,
                    razorpaySignature: paymentResponse.razorpay_signature || null,
                    totalAmount: this.totalAmount,
                    advancePaid: this.advanceAmount,
                    remainingAmount: this.remainingAmount,
                    paymentDate: new Date().toISOString(),
                    paymentStatus: 'advance_paid',
                    paymentMethod: 'razorpay'
                },
                status: 'confirmed',
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            };

            console.log('💾 Saving booking data:', bookingData);

            await this.saveBookingToFirebase(bookingData);
            await this.sendConfirmations(bookingData);
            this.showSuccessModal(bookingId, bookingData);

        } catch (error) {
            console.error('❌ Booking confirmation error:', error);
            this.showToast(
                `Payment successful! Payment ID: ${paymentResponse.razorpay_payment_id}. Please contact support for booking confirmation.`, 
                'error'
            );
        }

        this.hideLoading();
    }

    async saveBookingToFirebase(bookingData) {
        try {
            console.log('💾 Saving booking to Firebase');
            
            await db.collection('bookings').doc(bookingData.id).set(bookingData);
            console.log('✅ Booking saved to bookings collection');
            
            await db.collection('customers').doc(this.customerData.email).set({
                ...this.customerData,
                lastBookingId: bookingData.id,
                lastBookingDate: new Date().toISOString(),
                totalBookings: firebase.firestore.FieldValue.increment(1),
                updatedAt: new Date().toISOString()
            }, { merge: true });
            console.log('✅ Customer data saved');

        } catch (error) {
            console.error('❌ Error saving booking:', error);
            throw error;
        }
    }

    async sendConfirmations(bookingData) {
        console.log('📧 Sending confirmation emails');
        
        try {
            await this.sendEmailConfirmation(bookingData);
            await this.notifyHotelClient(bookingData);
        } catch (error) {
            console.error('❌ Error sending confirmations:', error);
        }
    }

    async sendEmailConfirmation(bookingData) {
        try {
            console.log('📧 Sending customer confirmation email');
            
            const emailData = {
                from: {
                    email: 'test@trial-3z0vklo7q7o4jpn0.mlsend.com', // MailerSend trial domain
                    name: 'Event Booking System'
                },
                to: [{
                    email: bookingData.customer.email,
                    name: bookingData.customer.name
                }],
                subject: `🎉 Booking Confirmed - ${bookingData.id}`,
                html: this.generateEmailTemplate(bookingData)
            };

            console.log('📧 Customer email data:', emailData);

            const response = await fetch('https://api.mailersend.com/v1/email', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${this.MAILERSEND_API_TOKEN}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(emailData)
            });

            if (response.ok) {
                console.log('✅ Customer email sent successfully');
                this.showToast('Confirmation email sent!', 'success');
            } else {
                const errorText = await response.text();
                console.error('❌ Customer email sending failed:', errorText);
            }
        } catch (error) {
            console.error('❌ Customer email sending failed:', error);
        }
    }

    async notifyHotelClient(bookingData) {
        try {
            console.log('📧 Sending admin notification email');
            
            const clientEmailData = {
                from: {
                    email: 'test@trial-3z0vklo7q7o4jpn0.mlsend.com', // MailerSend trial domain
                    name: 'Event Booking System'
                },
                to: [{
                    email: 'spoonfeed.devp@gmail.com', // Your admin email
                    name: 'Hotel Manager'
                }],
                subject: `New Booking Received - ${bookingData.id}`,
                html: this.generateClientNotificationTemplate(bookingData)
            };

            console.log('📧 Admin email data:', clientEmailData);

            const response = await fetch('https://api.mailersend.com/v1/email', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${this.MAILERSEND_API_TOKEN}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(clientEmailData)
            });

            if (response.ok) {
                console.log('✅ Admin notification sent successfully');
            } else {
                const errorText = await response.text();
                console.error('❌ Admin notification failed:', errorText);
            }
        } catch (error) {
            console.error('❌ Admin notification failed:', error);
        }
    }

    generateEmailTemplate(bookingData) {
        return `
            <!DOCTYPE html>
            <html>
            <head>
                <style>
                    .container { max-width: 600px; margin: 0 auto; font-family: Arial, sans-serif; }
                    .header { background: linear-gradient(135deg, #667eea, #764ba2); color: white; padding: 30px; text-align: center; }
                    .content { padding: 30px; background: white; }
                    .booking-details { background: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0; }
                    .footer { text-align: center; color: #666; font-size: 14px; padding: 20px; }
                </style>
            </head>
            <body>
                <div class="container">
                    <div class="header">
                        <h1>🎉 Booking Confirmed!</h1>
                        <p>Your venue has been successfully booked</p>
                    </div>
                    <div class="content">
                        <p>Dear ${bookingData.customer.name},</p>
                        <p>Thank you for choosing us! Your venue booking has been confirmed. Here are your booking details:</p>
                        
                        <div class="booking-details">
                            <h3>📋 Booking Information</h3>
                            <p><strong>Booking ID:</strong> ${bookingData.id}</p>
                            <p><strong>Venue:</strong> ${bookingData.venueName}</p>
                            <p><strong>Location:</strong> ${bookingData.venueLocation || ''}</p>
                            <p><strong>Date:</strong> ${new Date(bookingData.eventDetails.date).toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
                            <p><strong>Time:</strong> ${this.formatTime(bookingData.eventDetails.startTime)}</p>
                            <p><strong>Duration:</strong> ${bookingData.eventDetails.duration} hours</p>
                            <p><strong>Guests:</strong> ${bookingData.eventDetails.guests}</p>
                        </div>

                        <div class="booking-details">
                            <h3>💰 Payment Details</h3>
                            <p><strong>Total Amount:</strong> ₹${bookingData.payment.totalAmount.toLocaleString('en-IN')}</p>
                            <p><strong>Advance Paid:</strong> ₹${bookingData.payment.advancePaid.toLocaleString('en-IN')}</p>
                            <p><strong>Remaining Amount:</strong> ₹${bookingData.payment.remainingAmount.toLocaleString('en-IN')}</p>
                            <p><strong>Payment ID:</strong> ${bookingData.payment.razorpayPaymentId}</p>
                        </div>

                        ${bookingData.customer.specialRequests ? `
                        <div class="booking-details">
                            <h3>📝 Special Requests</h3>
                            <p>${bookingData.customer.specialRequests}</p>
                        </div>
                        ` : ''}

                        <p><strong>Important Notes:</strong></p>
                        <ul>
                            <li>Please arrive 30 minutes before your scheduled time</li>
                            <li>The remaining amount (₹${bookingData.payment.remainingAmount.toLocaleString('en-IN')}) needs to be paid on the event day</li>
                            <li>For any changes or cancellations, please contact us at least 24 hours in advance</li>
                        </ul>

                        <p>We look forward to hosting your event and making it memorable!</p>
                        
                        <p>For any queries, please contact us or reply to this email.</p>
                        
                        <p>Best regards,<br>The Event Booking Team</p>
                    </div>
                    <div class="footer">
                        <p>This is an automated confirmation email.</p>
                        <p>Please save this email for your records.</p>
                    </div>
                </div>
            </body>
            </html>
        `;
    }

    generateClientNotificationTemplate(bookingData) {
        return `
            <!DOCTYPE html>
            <html>
            <head>
                <style>
                    .container { max-width: 600px; margin: 0 auto; font-family: Arial, sans-serif; }
                    .header { background: #1f2937; color: white; padding: 20px; text-align: center; }
                    .content { padding: 20px; background: white; }
                    .booking-details { background: #f0fff4; padding: 15px; border-left: 4px solid #10b981; margin: 15px 0; }
                    .customer-details { background: #fef3c7; padding: 15px; border-left: 4px solid #f59e0b; margin: 15px 0; }
                </style>
            </head>
            <body>
                <div class="container">
                    <div class="header">
                        <h2>🔔 New Booking Alert</h2>
                    </div>
                    <div class="content">
                        <p>A new booking has been confirmed on your platform:</p>
                        
                        <div class="booking-details">
                            <h3>Booking Details</h3>
                            <p><strong>Booking ID:</strong> ${bookingData.id}</p>
                            <p><strong>Venue:</strong> ${bookingData.venueName}</p>
                            <p><strong>Date:</strong> ${new Date(bookingData.eventDetails.date).toLocaleDateString('en-IN')}</p>
                            <p><strong>Time:</strong> ${this.formatTime(bookingData.eventDetails.startTime)}</p>
                            <p><strong>Duration:</strong> ${bookingData.eventDetails.duration} hours</p>
                            <p><strong>Guests:</strong> ${bookingData.eventDetails.guests}</p>
                            <p><strong>Catering:</strong> ${bookingData.eventDetails.cateringOption}</p>
                        </div>

                        <div class="customer-details">
                            <h3>Customer Information</h3>
                            <p><strong>Name:</strong> ${bookingData.customer.name}</p>
                            <p><strong>Email:</strong> ${bookingData.customer.email}</p>
                            <p><strong>Phone:</strong> ${bookingData.customer.phone}</p>
                            ${bookingData.customer.address ? `<p><strong>Address:</strong> ${bookingData.customer.address}</p>` : ''}
                            ${bookingData.customer.specialRequests ? `<p><strong>Special Requests:</strong> ${bookingData.customer.specialRequests}</p>` : ''}
                        </div>

                        <div class="booking-details">
                            <h3>Payment Information</h3>
                            <p><strong>Total Amount:</strong> ₹${bookingData.payment.totalAmount.toLocaleString('en-IN')}</p>
                            <p><strong>Advance Received:</strong> ₹${bookingData.payment.advancePaid.toLocaleString('en-IN')}</p>
                            <p><strong>Remaining to Collect:</strong> ₹${bookingData.payment.remainingAmount.toLocaleString('en-IN')}</p>
                            <p><strong>Payment ID:</strong> ${bookingData.payment.razorpayPaymentId}</p>
                        </div>

                        <p>Please ensure all arrangements are made for this booking.</p>
                    </div>
                </div>
            </body>
            </html>
        `;
    }

    generateBookingId() {
        const date = new Date();
        const year = date.getFullYear().toString().slice(-2);
        const month = (date.getMonth() + 1).toString().padStart(2, '0');
        const day = date.getDate().toString().padStart(2, '0');
        const random = Math.random().toString(36).substr(2, 4).toUpperCase();
        return `BK${year}${month}${day}${random}`;
    }

    showSuccessModal(bookingId, bookingData) {
        console.log('🎉 Showing success modal for booking:', bookingId);
        
        const modal = document.getElementById('successModal');
        const bookingIdElement = document.getElementById('bookingIdDisplay');
        
        if (bookingIdElement) {
            bookingIdElement.textContent = bookingId;
        }

        if (modal) {
            modal.classList.add('active');
        }

        this.currentBooking = bookingData;
    }

    showLoading(message = 'Processing...') {
        console.log('⏳ Showing loading:', message);
        
        const overlay = document.getElementById('loadingOverlay');
        const messageEl = document.querySelector('.loading-content p');
        if (messageEl) messageEl.textContent = message;
        if (overlay) overlay.classList.add('active');
    }

    hideLoading() {
        console.log('✅ Hiding loading');
        
        const overlay = document.getElementById('loadingOverlay');
        if (overlay) overlay.classList.remove('active');
    }

    showToast(message, type = 'info') {
        console.log(`📢 Toast (${type}):`, message);
        
        const toast = document.createElement('div');
        toast.className = `toast ${type} show`;
        
        const iconMap = {
            success: 'check-circle',
            error: 'exclamation-circle',
            info: 'info-circle'
        };
        
        toast.innerHTML = `
            <i class="fas fa-${iconMap[type]}"></i>
            <div>
                <strong>${type === 'success' ? 'Success!' : type === 'error' ? 'Error!' : 'Info'}</strong>
                <p>${message}</p>
            </div>
        `;
        
        document.body.appendChild(toast);
        
        setTimeout(() => {
            toast.classList.remove('show');
            setTimeout(() => {
                if (document.body.contains(toast)) {
                    document.body.removeChild(toast);
                }
            }, 300);
        }, 5000);
    }

    // Generate PDF ticket (placeholder implementation)
    generatePDFTicket() {
        if (!this.currentBooking) {
            this.showToast('No booking data available for PDF generation', 'error');
            return;
        }

        console.log('📄 Generating PDF ticket');
        this.showToast('PDF generation feature coming soon!', 'info');
        
        // For now, download booking details as text file
        this.downloadBookingDetails();
    }

    downloadBookingDetails() {
        if (!this.currentBooking) return;

        const bookingText = `
BOOKING CONFIRMATION
====================

Booking ID: ${this.currentBooking.id}
Venue: ${this.currentBooking.venueName}
Location: ${this.currentBooking.venueLocation || 'N/A'}

Customer Details:
- Name: ${this.currentBooking.customer.name}
- Email: ${this.currentBooking.customer.email}
- Phone: ${this.currentBooking.customer.phone}

Event Details:
- Date: ${new Date(this.currentBooking.eventDetails.date).toLocaleDateString('en-IN')}
- Time: ${this.formatTime(this.currentBooking.eventDetails.startTime)}
- Duration: ${this.currentBooking.eventDetails.duration} hours
- Guests: ${this.currentBooking.eventDetails.guests}

Payment Details:
- Total Amount: ₹${this.currentBooking.payment.totalAmount.toLocaleString('en-IN')}
- Advance Paid: ₹${this.currentBooking.payment.advancePaid.toLocaleString('en-IN')}
- Remaining: ₹${this.currentBooking.payment.remainingAmount.toLocaleString('en-IN')}
- Payment ID: ${this.currentBooking.payment.razorpayPaymentId}

Thank you for choosing our venue!
        `;

        const blob = new Blob([bookingText], { type: 'text/plain' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `booking-${this.currentBooking.id}.txt`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);

        this.showToast('Booking details downloaded!', 'success');
    }
}

// Global functions for modal actions
function downloadPDFTicket() {
    if (window.paymentHandler) {
        window.paymentHandler.generatePDFTicket();
    }
}

function goToHome() {
    window.location.href = 'index.html';
}

// Initialize payment handler when page loads
document.addEventListener('DOMContentLoaded', () => {
    console.log('🚀 DOM loaded, initializing PaymentHandler');
    window.paymentHandler = new PaymentHandler();
});