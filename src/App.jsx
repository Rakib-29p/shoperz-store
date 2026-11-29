import React, { useState, useEffect, useMemo } from 'react';
import {
  ShoppingCart,
  Search,
  X,
  Plus,
  Minus,
  Trash2,
  CheckCircle2,
  Package,
  ShieldCheck,
  Truck,
  Zap,
  ArrowRight,
  Lock,
  LogOut,
  TrendingUp,
  Clock,
  Check,
  Star,
  AlertCircle,
  Heart,
  PhoneCall,
  CreditCard,
  User,
  UserPlus,
  Image as ImageIcon,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff
} from 'lucide-react';
import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  signInAnonymously,
  signInWithCustomToken,
  onAuthStateChanged
} from 'firebase/auth';
import {
  getFirestore,
  collection,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  serverTimestamp
} from 'firebase/firestore';

// ============================================================================
// 1. FIREBASE CONFIGURATION & SAFE INITIALIZATION
// ============================================================================

const getFirebaseConfig = () => {
  try {
    if (typeof __firebase_config !== 'undefined' && __firebase_config) {
      return typeof __firebase_config === 'string'
        ? JSON.parse(__firebase_config)
        : __firebase_config;
    }
  } catch (err) {
    console.warn('Error parsing __firebase_config:', err);
  }

  const env = typeof import.meta !== 'undefined' && import.meta.env ? import.meta.env : {};
  return {
    apiKey: env.VITE_FIREBASE_API_KEY || 'demo-api-key',
    authDomain: env.VITE_FIREBASE_AUTH_DOMAIN || 'shoperz-demo.firebaseapp.com',
    projectId: env.VITE_FIREBASE_PROJECT_ID || 'shoperz-demo',
    storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET || 'shoperz-demo.appspot.com',
    messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID || '1234567890',
    appId: env.VITE_FIREBASE_APP_ID || '1:1234567890:web:abcdef'
  };
};

const appId = typeof __app_id !== 'undefined' && __app_id ? __app_id : 'shoperz-storefront';
const firebaseConfig = getFirebaseConfig();

let authInstance = null;
let dbInstance = null;
let firebaseReady = false;

try {
  const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
  authInstance = getAuth(app);
  dbInstance = getFirestore(app);
  firebaseReady = true;
} catch (err) {
  console.error('Firebase initialization failed:', err);
  firebaseReady = false;
}

// ============================================================================
// 2. PRODUCT CATALOG, BANNERS & HELPERS
// ============================================================================

const INITIAL_PRODUCTS = [
  {
    id: 'prod-1',
    name: 'Sony WH-1000XM5 Wireless Headphones',
    category: 'Electronics',
    price: 299.0,
    oldPrice: 349.0,
    rating: 4.9,
    reviews: 342,
    discount: '15% OFF',
    image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=80',
    description:
      'Industry-leading noise cancellation with 30-hour battery life, crystal-clear hands-free calling, and ultra-comfortable lightweight design.'
  },
  {
    id: 'prod-2',
    name: 'Apple Watch Series Ultra Edition',
    category: 'Gadgets',
    price: 399.0,
    oldPrice: 449.0,
    rating: 4.8,
    reviews: 215,
    discount: '11% OFF',
    image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=900&q=80',
    description:
      'Precision-crafted smartwatch with always-on Retina display, heart rate & fitness tracking, water resistance, and 7-day standby battery.'
  },
  {
    id: 'prod-3',
    name: 'Classic Casual Denim Jacket',
    category: 'Fashion',
    price: 65.0,
    oldPrice: 85.0,
    rating: 4.7,
    reviews: 128,
    discount: '24% OFF',
    image: 'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=900&q=80',
    description:
      'Premium breathable cotton denim tailored for a modern regular fit. Ideal for everyday casual outings and all-season layering.'
  },
  {
    id: 'prod-4',
    name: 'Nike Air Zoom Running Sneakers',
    category: 'Shoes',
    price: 120.0,
    oldPrice: 150.0,
    rating: 4.9,
    reviews: 410,
    discount: '20% OFF',
    image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=900&q=80',
    description:
      'Responsive foam cushioning with high-traction rubber outsole and breathable mesh upper built for speed and all-day comfort.'
  },
  {
    id: 'prod-5',
    name: 'RGB Mechanical Gaming Keyboard',
    category: 'Electronics',
    price: 110.0,
    oldPrice: 135.0,
    rating: 4.8,
    reviews: 289,
    discount: '19% OFF',
    image: 'https://images.unsplash.com/photo-1511467687858-23d96c32e4ae?auto=format&fit=crop&w=900&q=80',
    description:
      'Tactile mechanical switches with customizable per-key RGB backlighting, anti-ghosting N-key rollover, and detachable braided USB-C cable.'
  },
  {
    id: 'prod-6',
    name: 'Smart Electric Pour-Over Kettle',
    category: 'Home & Kitchen',
    price: 79.0,
    oldPrice: 99.0,
    rating: 4.7,
    reviews: 164,
    discount: '20% OFF',
    image: 'https://images.unsplash.com/photo-1517668808822-9ebb02f2a0e6?auto=format&fit=crop&w=900&q=80',
    description:
      'Fast-boiling stainless steel electric kettle with precision gooseneck spout and auto shut-off protection for coffee and tea lovers.'
  },
  {
    id: 'prod-7',
    name: 'Summer Breeze Women Fashion Set',
    category: 'Fashion',
    price: 89.0,
    oldPrice: 115.0,
    rating: 4.6,
    reviews: 98,
    discount: '23% OFF',
    image: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=900&q=80',
    description:
      'Soft, lightweight fabric designed with vibrant styling and flattering comfort for everyday wear and special occasions.'
  },
  {
    id: 'prod-8',
    name: 'Modern Ceramic Home Decor Vase Set',
    category: 'Home & Kitchen',
    price: 49.0,
    oldPrice: 65.0,
    rating: 4.8,
    reviews: 142,
    discount: '25% OFF',
    image: 'https://images.unsplash.com/photo-1578500494198-246f612d3b3d?auto=format&fit=crop&w=900&q=80',
    description:
      'Set of 3 handcrafted matte ceramic vases to elevate your living room, office desk, or dining table aesthetic.'
  },
  {
    id: 'prod-9',
    name: 'Pro Wireless Gaming Mouse',
    category: 'Electronics',
    price: 69.0,
    oldPrice: 89.0,
    rating: 4.8,
    reviews: 196,
    discount: '22% OFF',
    image: 'https://images.unsplash.com/photo-1527814050087-3793815479db?auto=format&fit=crop&w=900&q=80',
    description:
      'Ultra-lightweight ergonomic wireless gaming mouse with 26,000 DPI optical sensor and low-latency lightspeed connection.'
  },
  {
    id: 'prod-10',
    name: 'Polarized Classic Aviator Sunglasses',
    category: 'Fashion',
    price: 45.0,
    oldPrice: 60.0,
    rating: 4.7,
    reviews: 112,
    discount: '25% OFF',
    image: 'https://images.unsplash.com/photo-1572635196237-14b3f281503f?auto=format&fit=crop&w=900&q=80',
    description:
      'UV400 polarized lenses with lightweight metal frame designed for bright outdoor days and stylish everyday wear.'
  },
  {
    id: 'prod-11',
    name: 'Urban Street High-Top Sneakers',
    category: 'Shoes',
    price: 105.0,
    oldPrice: 130.0,
    rating: 4.8,
    reviews: 175,
    discount: '19% OFF',
    image: 'https://images.unsplash.com/photo-1600185365926-3a2ce3cdb9eb?auto=format&fit=crop&w=900&q=80',
    description:
      'Durable leather and canvas upper with cushioned insole and non-slip rubber sole for all-day streetwear comfort.'
  },
  {
    id: 'prod-12',
    name: 'Portable Fast-Charge Power Bank 20000mAh',
    category: 'Gadgets',
    price: 55.0,
    oldPrice: 70.0,
    rating: 4.8,
    reviews: 254,
    discount: '21% OFF',
    image: 'https://images.unsplash.com/photo-1609091839311-d5365f9ff1c5?auto=format&fit=crop&w=900&q=80',
    description:
      'High-capacity 20,000mAh fast-charging power bank with dual USB output and PD USB-C port for phones and tablets.'
  },
  {
    id: 'prod-13',
    name: 'Minimalist Desk Table Lamp LED',
    category: 'Home & Kitchen',
    price: 39.0,
    oldPrice: 52.0,
    rating: 4.7,
    reviews: 88,
    discount: '25% OFF',
    image: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=900&q=80',
    description:
      'Eye-friendly dimmable LED study and desk lamp with 3 color temperatures and sleek modern aluminum stand.'
  },
  {
    id: 'prod-14',
    name: 'True Wireless Noise-Canceling Earbuds',
    category: 'Gadgets',
    price: 85.0,
    oldPrice: 110.0,
    rating: 4.8,
    reviews: 304,
    discount: '23% OFF',
    image: 'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&w=900&q=80',
    description:
      'Compact wireless earbuds with punchy bass, touch controls, sweat resistance, and 28-hour total case battery.'
  },
  {
    id: 'prod-15',
    name: 'Everyday Canvas Messenger Backpack',
    category: 'Fashion',
    price: 58.0,
    oldPrice: 75.0,
    rating: 4.7,
    reviews: 139,
    discount: '23% OFF',
    image: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=900&q=80',
    description:
      'Water-resistant everyday backpack with padded laptop compartment, organizer pockets, and ergonomic shoulder straps.'
  },
  {
    id: 'prod-16',
    name: 'Lace-Up Athletic Court Trainers',
    category: 'Shoes',
    price: 95.0,
    oldPrice: 120.0,
    rating: 4.6,
    reviews: 151,
    discount: '21% OFF',
    image: 'https://images.unsplash.com/photo-1549298916-b41d501d3772?auto=format&fit=crop&w=900&q=80',
    description:
      'Versatile court-inspired athletic shoes combining clean classic style with shock-absorbing midsoles.'
  }
];

const CATEGORIES = ['All', 'Electronics', 'Gadgets', 'Fashion', 'Shoes', 'Home & Kitchen'];
const ORDER_STATUSES = ['Pending', 'Processing', 'Shipped', 'Delivered'];
const PAYMENT_METHODS = ['Cash on Delivery (COD)', 'bKash / Nagad', 'Credit / Debit Card'];

const PROMO_BANNERS = [
  {
    id: 'banner-1',
    badge: 'Weekend Mega Campaign',
    title: 'Upgrade Your Tech & Lifestyle — Extra 20% Off!',
    subtitle:
      'Register a free Shoperz account today for faster checkout, exclusive member deals, and priority doorstep delivery.',
    ctaText: 'Shop Hot Deals',
    categoryTarget: 'Gadgets',
    gradient: 'from-amber-500 via-orange-500 to-rose-600',
    image:
      'https://images.unsplash.com/photo-1511467687858-23d96c32e4ae?auto=format&fit=crop&w=900&q=80',
    bgImages: [
      'https://images.unsplash.com/photo-1511467687858-23d96c32e4ae?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1527814050087-3793815479db?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1615663245857-ac93bb7c39e7?auto=format&fit=crop&w=900&q=80'
    ]
  },
  {
    id: 'banner-2',
    badge: 'Audio & Gaming Fest',
    title: 'Next-Gen Wireless Headphones & RGB Gear',
    subtitle:
      'Experience studio-grade sound and pro-level precision with up to ৳5,000 instant savings on top electronics.',
    ctaText: 'Explore Electronics',
    categoryTarget: 'Electronics',
    gradient: 'from-blue-700 via-indigo-700 to-violet-800',
    image:
      'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=80'
  },
  {
    id: 'banner-3',
    badge: 'New Season Fashion',
    title: 'Trending Sneakers & Casual Streetwear',
    subtitle:
      'Step out in style with fresh arrivals and enjoy 25% seasonal discount plus free delivery over ৳1,500.',
    ctaText: 'Shop Fashion',
    categoryTarget: 'Fashion',
    gradient: 'from-emerald-600 via-teal-700 to-cyan-800',
    image:
      'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=900&q=80'
  }
];

const formatCurrency = (amount) => {
  const num = Number(amount) || 0;
  return `৳${num.toLocaleString('en-BD', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
  })}`;
};

// ============================================================================
// 3. ERROR BOUNDARY
// ============================================================================

class StoreErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || 'Unexpected error occurred.'
    };
  }

  componentDidCatch(error, info) {
    console.error('ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-8 text-center shadow-lg">
            <AlertCircle className="w-12 h-12 text-rose-500 mx-auto mb-3" />
            <h2 className="text-xl font-bold text-slate-900 mb-2">Something went wrong</h2>
            <p className="text-sm text-slate-600 mb-6">{this.state.errorMessage}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full py-3 px-5 rounded-xl bg-blue-600 text-white font-semibold hover:bg-blue-700 transition cursor-pointer"
            >
              Reload Shoperz
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

// ============================================================================
// 4. MAIN SHOPERZ STOREFRONT APPLICATION
// ============================================================================

function ShoperzStorefrontApp() {
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(true);

  const [products, setProducts] = useState(() => {
    try {
      const saved = localStorage.getItem('shoperz_products_v1');
      return saved ? JSON.parse(saved) : INITIAL_PRODUCTS;
    } catch {
      return INITIAL_PRODUCTS;
    }
  });
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('featured');
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [wishlist, setWishlist] = useState([]);

  const [currentUserAccount, setCurrentUserAccount] = useState(() => {
    try {
      const savedUser = localStorage.getItem('shoperz_active_user_v1');
      return savedUser ? JSON.parse(savedUser) : null;
    } catch {
      return null;
    }
  });
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isUserAuthModalOpen, setIsUserAuthModalOpen] = useState(false);
  const [userAuthMode, setUserAuthMode] = useState('login');
  const [authName, setAuthName] = useState('');
  const [authPhone, setAuthPhone] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authAddress, setAuthAddress] = useState('');
  const [userAuthError, setUserAuthError] = useState('');

  const [cart, setCart] = useState(() => {
    try {
      const saved = localStorage.getItem('shoperz_cart_v1');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState(PAYMENT_METHODS[0]);
  const [customerNotes, setCustomerNotes] = useState('');
  const [checkoutError, setCheckoutError] = useState('');
  const [isPlacingOrder, setIsPlacingOrder] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState(null);

  const [isAdminModalOpen, setIsAdminModalOpen] = useState(false);
  const [adminPasscode, setAdminPasscode] = useState('');
  const [adminError, setAdminError] = useState('');
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState(false);
  const [adminActiveTab, setAdminActiveTab] = useState('orders');
  const [adminFilterStatus, setAdminFilterStatus] = useState('All');
  const [adminSearch, setAdminSearch] = useState('');
  const [updatingOrderId, setUpdatingOrderId] = useState(null);
  const [expandedOrderIds, setExpandedOrderIds] = useState({});

  const [activeBannerIdx, setActiveBannerIdx] = useState(0);

  const [newProdName, setNewProdName] = useState('');
  const [newProdCategory, setNewProdCategory] = useState('Electronics');
  const [newProdPrice, setNewProdPrice] = useState('');
  const [newProdOldPrice, setNewProdOldPrice] = useState('');
  const [newProdDiscount, setNewProdDiscount] = useState('');
  const [newProdImage, setNewProdImage] = useState('');
  const [newProdDesc, setNewProdDesc] = useState('');

  const [toastMessage, setToastMessage] = useState('');
  const showToast = (msg) => setToastMessage(msg);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(() => setToastMessage(''), 2800);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  useEffect(() => {
    const interval = setInterval(() => {
      setActiveBannerIdx((prev) => (prev + 1) % PROMO_BANNERS.length);
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  const toggleOrderItemsVisibility = (orderId) => {
    setExpandedOrderIds((prev) => ({
      ...prev,
      [orderId]: !prev[orderId]
    }));
  };

  useEffect(() => {
    try {
      localStorage.setItem('shoperz_cart_v1', JSON.stringify(cart));
    } catch (err) {
      console.warn('Could not save cart:', err);
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem('shoperz_products_v1', JSON.stringify(products));
    } catch (err) {
      console.warn('Could not save products:', err);
    }
  }, [products]);

  useEffect(() => {
    if (!firebaseReady || !authInstance) {
      setAuthReady(true);
      return;
    }

    let isMounted = true;
    const unsubscribe = onAuthStateChanged(authInstance, (currentUser) => {
      if (!isMounted) return;
      setUser(currentUser);
      setAuthReady(true);
    });

    const authenticate = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(authInstance, __initial_auth_token);
        } else if (!authInstance.currentUser) {
          await signInAnonymously(authInstance);
        }
      } catch (err) {
        console.error('Auth error:', err);
        if (isMounted) setAuthReady(true);
      }
    };

    authenticate();
    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!authReady) return;

    let localFallbackOrders = [];
    try {
      const savedOrders = localStorage.getItem('shoperz_orders_fallback_v1');
      if (savedOrders) localFallbackOrders = JSON.parse(savedOrders);
    } catch {
      localFallbackOrders = [];
    }

    if (!firebaseReady || !dbInstance || !user) {
      setOrders(localFallbackOrders);
      setOrdersLoading(false);
      return;
    }

    setOrdersLoading(true);
    const ordersRef = collection(dbInstance, 'artifacts', appId, 'public', 'data', 'orders');
    const ordersQuery = query(ordersRef);

    const unsubscribe = onSnapshot(
      ordersQuery,
      (snapshot) => {
        const fetchedOrders = snapshot.docs.map((docSnap) => {
          const data = docSnap.data();
          const createdAtMs =
            data.createdAt?.toMillis?.() ||
            (typeof data.createdAtMs === 'number' ? data.createdAtMs : Date.now());
          return {
            id: docSnap.id,
            ...data,
            createdAtMs
          };
        });
        fetchedOrders.sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
        setOrders(fetchedOrders);
        setOrdersLoading(false);
      },
      (err) => {
        console.error('Firestore listener error:', err);
        setOrders(localFallbackOrders);
        setOrdersLoading(false);
      }
    );

    return () => unsubscribe();
  }, [authReady, user]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((item) => {
      const matchesCat = selectedCategory === 'All' || item.category === selectedCategory;
      const matchesQuery =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });

    if (sortBy === 'price-asc') return [...list].sort((a, b) => a.price - b.price);
    if (sortBy === 'price-desc') return [...list].sort((a, b) => b.price - a.price);
    if (sortBy === 'rating') return [...list].sort((a, b) => b.rating - a.rating);
    return list;
  }, [products, selectedCategory, searchQuery, sortBy]);

  const cartCount = useMemo(() => cart.reduce((sum, item) => sum + item.quantity, 0), [cart]);
  const cartSubtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [cart]
  );
  const shippingFee = cartSubtotal === 0 || cartSubtotal >= 1500 ? 0 : 120;
  const cartTotal = cartSubtotal + shippingFee;

  const handleAddToCart = (product) => {
    setCart((prev) => {
      const idx = prev.findIndex((i) => i.id === product.id);
      if (idx > -1) {
        const updated = [...prev];
        updated[idx] = { ...updated[idx], quantity: updated[idx].quantity + 1 };
        return updated;
      }
      return [
        ...prev,
        {
          id: product.id,
          name: product.name,
          price: product.price,
          image: product.image,
          category: product.category,
          quantity: 1
        }
      ];
    });
    showToast(`Added "${product.name}" to your cart!`);
  };

  const toggleWishlist = (productId) => {
    setWishlist((prev) =>
      prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId]
    );
  };

  const handleUpdateQty = (productId, delta) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.id === productId ? { ...item, quantity: item.quantity + delta } : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const handleRemoveFromCart = (productId) => {
    setCart((prev) => prev.filter((item) => item.id !== productId));
  };

  const handleOpenCheckout = () => {
    if (cart.length === 0) return;
    setCheckoutError('');
    if (currentUserAccount) {
      if (!customerName) setCustomerName(currentUserAccount.name || '');
      if (!customerPhone) setCustomerPhone(currentUserAccount.phone || '');
      if (!customerAddress) setCustomerAddress(currentUserAccount.address || '');
    }
    setIsCartOpen(false);
    setIsCheckoutOpen(true);
  };

  const handleUserAuthSubmit = (e) => {
    e.preventDefault();
    setUserAuthError('');

    const emailClean = authEmail.trim().toLowerCase();
    const passClean = authPassword.trim();

    if (!emailClean || !passClean) {
      setUserAuthError('Please enter your email/user ID and password.');
      return;
    }

    let registeredUsers = [];
    try {
      registeredUsers = JSON.parse(localStorage.getItem('shoperz_users_db_v1') || '[]');
    } catch {
      registeredUsers = [];
    }

    if (userAuthMode === 'register') {
      const nameClean = authName.trim();
      const phoneClean = authPhone.trim();
      if (!nameClean || !phoneClean) {
        setUserAuthError('Please fill in your full name and phone number.');
        return;
      }
      const alreadyExists = registeredUsers.some((u) => u.email === emailClean);
      if (alreadyExists) {
        setUserAuthError('This User ID / Email is already registered. Please login.');
        return;
      }

      const newUser = {
        id: `USR-${Date.now()}`,
        name: nameClean,
        phone: phoneClean,
        email: emailClean,
        password: passClean,
        address: authAddress.trim()
      };

      const updatedUsers = [...registeredUsers, newUser];
      localStorage.setItem('shoperz_users_db_v1', JSON.stringify(updatedUsers));
      localStorage.setItem('shoperz_active_user_v1', JSON.stringify(newUser));
      setCurrentUserAccount(newUser);
      setIsUserAuthModalOpen(false);
      setAuthName('');
      setAuthPhone('');
      setAuthEmail('');
      setAuthPassword('');
      setAuthAddress('');
      showToast(`Welcome to Shoperz, ${newUser.name}!`);
    } else {
      const found = registeredUsers.find(
        (u) => u.email === emailClean && u.password === passClean
      );
      if (!found) {
        setUserAuthError('Invalid User ID / Email or Password.');
        return;
      }
      localStorage.setItem('shoperz_active_user_v1', JSON.stringify(found));
      setCurrentUserAccount(found);
      setIsUserAuthModalOpen(false);
      setAuthEmail('');
      setAuthPassword('');
      showToast(`Welcome back, ${found.name}!`);
    }
  };

  const handleUserLogout = () => {
    localStorage.removeItem('shoperz_active_user_v1');
    setCurrentUserAccount(null);
    showToast('Logged out from your account.');
  };

  const handleAdminAddProduct = (e) => {
    e.preventDefault();
    const title = newProdName.trim();
    const priceNum = parseFloat(newProdPrice);
    if (!title || isNaN(priceNum) || priceNum <= 0) {
      showToast('Please enter a valid product name and price.');
      return;
    }

    const oldPriceNum = parseFloat(newProdOldPrice);
    const createdProduct = {
      id: `prod-${Date.now()}`,
      name: title,
      category: newProdCategory,
      price: priceNum,
      oldPrice: !isNaN(oldPriceNum) && oldPriceNum > priceNum ? oldPriceNum : null,
      rating: 5.0,
      reviews: 1,
      discount: newProdDiscount.trim() || null,
      image:
        newProdImage.trim() ||
        'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=900&q=80',
      description:
        newProdDesc.trim() || 'Premium quality product available now at Shoperz Online Mega Store.'
    };

    setProducts((prev) => [createdProduct, ...prev]);
    setNewProdName('');
    setNewProdPrice('');
    setNewProdOldPrice('');
    setNewProdDiscount('');
    setNewProdImage('');
    setNewProdDesc('');
    showToast(`Added "${createdProduct.name}" to storefront!`);
  };

  const handleAdminDeleteProduct = (productId, productName) => {
    setProducts((prev) => prev.filter((item) => item.id !== productId));
    setCart((prev) => prev.filter((item) => item.id !== productId));
    setWishlist((prev) => prev.filter((id) => id !== productId));
    if (selectedProduct?.id === productId) {
      setSelectedProduct(null);
    }
    showToast(`Removed "${productName}" from store.`);
  };

  const handleProductImageFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      showToast('Please select a valid image file (JPG, PNG, WEBP).');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setNewProdImage(reader.result);
        showToast('Product photo selected!');
      }
    };
    reader.onerror = () => {
      showToast('Could not read image file. Try another photo.');
    };
    reader.readAsDataURL(file);
  };

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    setCheckoutError('');

    const cleanName = customerName.trim();
    const cleanPhone = customerPhone.trim();
    const cleanAddress = customerAddress.trim();

    if (!cleanName || cleanName.length < 2) {
      setCheckoutError('Please enter your full name.');
      return;
    }
    if (!cleanPhone || cleanPhone.length < 6) {
      setCheckoutError('Please enter a valid phone number.');
      return;
    }
    if (!cleanAddress || cleanAddress.length < 5) {
      setCheckoutError('Please enter your complete delivery address.');
      return;
    }
    if (cart.length === 0) {
      setCheckoutError('Your cart is empty.');
      return;
    }

    setIsPlacingOrder(true);
    const orderNumber = `SHP-${Math.floor(100000 + Math.random() * 900000)}`;
    const nowMs = Date.now();

    const newOrderPayload = {
      orderNumber,
      customerName: cleanName,
      customerPhone: cleanPhone,
      customerAddress: cleanAddress,
      paymentMethod,
      customerNotes: customerNotes.trim(),
      items: cart.map((item) => ({
        id: item.id,
        name: item.name,
        price: item.price,
        quantity: item.quantity,
        image: item.image
      })),
      subtotal: cartSubtotal,
      shippingFee,
      total: cartTotal,
      status: 'Pending',
      createdAtMs: nowMs,
      userId: user?.uid || 'guest'
    };

    try {
      let createdDocId = `local-${nowMs}`;

      if (firebaseReady && dbInstance && user) {
        const ordersRef = collection(
          dbInstance,
          'artifacts',
          appId,
          'public',
          'data',
          'orders'
        );
        const docRef = await addDoc(ordersRef, {
          ...newOrderPayload,
          createdAt: serverTimestamp()
        });
        createdDocId = docRef.id;
      } else {
        const existingLocal = JSON.parse(
          localStorage.getItem('shoperz_orders_fallback_v1') || '[]'
        );
        const updatedLocal = [{ id: createdDocId, ...newOrderPayload }, ...existingLocal];
        localStorage.setItem('shoperz_orders_fallback_v1', JSON.stringify(updatedLocal));
        setOrders(updatedLocal);
      }

      setConfirmedOrder({ id: createdDocId, ...newOrderPayload });
      setCart([]);
      setCustomerName('');
      setCustomerPhone('');
      setCustomerAddress('');
      setCustomerNotes('');
      setIsCheckoutOpen(false);
      showToast(`Order ${orderNumber} placed successfully!`);
    } catch (err) {
      console.error('Order error:', err);
      setCheckoutError('Failed to place order. Please try again.');
    } finally {
      setIsPlacingOrder(false);
    }
  };

  const handleAdminLogin = (e) => {
    e.preventDefault();
    if (adminPasscode.trim() === '@pranta1') {
      setIsAdminAuthenticated(true);
      setAdminError('');
      setAdminPasscode('');
      showToast('Logged in as Admin (@pranta1)');
    } else {
      setAdminError('Incorrect admin password! Please try again.');
    }
  };

  const handleOrderStatusChange = async (orderId, nextStatus) => {
    setUpdatingOrderId(orderId);
    try {
      if (firebaseReady && dbInstance && user && !orderId.startsWith('local-')) {
        const orderDocRef = doc(
          dbInstance,
          'artifacts',
          appId,
          'public',
          'data',
          'orders',
          orderId
        );
        await updateDoc(orderDocRef, { status: nextStatus });
      } else {
        setOrders((prev) => {
          const next = prev.map((ord) =>
            ord.id === orderId ? { ...ord, status: nextStatus } : ord
          );
          localStorage.setItem('shoperz_orders_fallback_v1', JSON.stringify(next));
          return next;
        });
      }
      showToast(`Order status updated to ${nextStatus}`);
    } catch (err) {
      console.error('Status update error:', err);
      showToast('Failed to update status');
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const handleDeleteOrder = async (orderId) => {
    setUpdatingOrderId(orderId);
    try {
      if (firebaseReady && dbInstance && user && !orderId.startsWith('local-')) {
        const orderDocRef = doc(
          dbInstance,
          'artifacts',
          appId,
          'public',
          'data',
          'orders',
          orderId
        );
        await deleteDoc(orderDocRef);
      } else {
        setOrders((prev) => {
          const next = prev.filter((ord) => ord.id !== orderId);
          localStorage.setItem('shoperz_orders_fallback_v1', JSON.stringify(next));
          return next;
        });
      }
      showToast('Order deleted');
    } catch (err) {
      console.error('Delete order error:', err);
      showToast('Could not delete order');
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const adminMetrics = useMemo(() => {
    const totalRevenue = orders.reduce((acc, o) => acc + (Number(o.total) || 0), 0);
    const pendingCount = orders.filter((o) => o.status === 'Pending').length;
    const deliveredCount = orders.filter((o) => o.status === 'Delivered').length;
    return {
      totalOrders: orders.length,
      totalRevenue,
      pendingCount,
      deliveredCount
    };
  }, [orders]);

  const filteredAdminOrders = useMemo(() => {
    const q = adminSearch.trim().toLowerCase();
    return orders.filter((ord) => {
      const matchesStatus = adminFilterStatus === 'All' || ord.status === adminFilterStatus;
      const matchesText =
        !q ||
        (ord.orderNumber || '').toLowerCase().includes(q) ||
        (ord.customerName || '').toLowerCase().includes(q) ||
        (ord.customerPhone || '').toLowerCase().includes(q);
      return matchesStatus && matchesText;
    });
  }, [orders, adminFilterStatus, adminSearch]);

  const getStatusBadgeStyle = (status) => {
    switch (status) {
      case 'Pending':
        return 'bg-amber-100 text-amber-800 border-amber-300';
      case 'Processing':
        return 'bg-blue-100 text-blue-800 border-blue-300';
      case 'Shipped':
        return 'bg-indigo-100 text-indigo-800 border-indigo-300';
      case 'Delivered':
        return 'bg-emerald-100 text-emerald-800 border-emerald-300';
      default:
        return 'bg-slate-100 text-slate-800 border-slate-300';
    }
  };

  const heroSlide = PROMO_BANNERS[activeBannerIdx] || PROMO_BANNERS[0];
  const bgProductImages = heroSlide.bgImages || [
    heroSlide.image,
    products[0]?.image || INITIAL_PRODUCTS[0].image,
    products[1]?.image || INITIAL_PRODUCTS[1].image,
    products[3]?.image || INITIAL_PRODUCTS[3].image
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Top Promo Bar */}
      <div className="bg-gradient-to-r from-blue-700 via-indigo-700 to-blue-800 text-white text-xs py-2 px-4">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <p className="flex items-center gap-1.5 font-medium">
            <Zap className="w-3.5 h-3.5 text-amber-300 fill-amber-300" />
            <span>Flash Sale Live! Free Express Delivery on orders over ৳1,500</span>
          </p>
          <span className="inline-flex items-center gap-1 text-blue-100">
            <PhoneCall className="w-3 h-3" /> 24/7 Support
          </span>
        </div>
      </div>

      {/* Main Header */}
      <header className="sticky top-0 z-30 bg-white shadow-sm border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between gap-4">
          <a
            href="#products"
            onClick={() => {
              setSelectedCategory('All');
              setSearchQuery('');
            }}
            className="flex items-center gap-2.5 shrink-0 group"
          >
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white flex items-center justify-center shadow-md shadow-blue-600/20 group-hover:scale-105 transition">
              <ShoppingCart className="w-5 h-5" />
            </div>
            <div>
              <span className="text-xl sm:text-2xl font-extrabold tracking-tight bg-gradient-to-r from-blue-700 to-indigo-600 bg-clip-text text-transparent">
                Shoperz
              </span>
              <span className="hidden sm:block text-[10px] font-bold uppercase tracking-widest text-slate-400 -mt-1">
                Mega Store
              </span>
            </div>
          </a>

          <div className="hidden md:flex flex-1 max-w-md mx-4">
            <div className="relative w-full">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search electronics, gadgets, fashion, shoes..."
                className="w-full pl-10 pr-9 py-2.5 bg-slate-100 border border-slate-200 rounded-full text-sm outline-none focus:bg-white focus:border-blue-600 transition"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <div className="relative">
              <button
                type="button"
                onClick={() => setIsUserMenuOpen((prev) => !prev)}
                aria-label="User Account Menu"
                className="relative inline-flex items-center justify-center w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-slate-100 hover:bg-blue-50 border border-slate-200 text-slate-700 hover:text-blue-600 transition cursor-pointer"
              >
                <User className="w-5 h-5" />
                {currentUserAccount && (
                  <span className="absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-500 border-2 border-white" />
                )}
              </button>

              {isUserMenuOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setIsUserMenuOpen(false)} />
                  <div className="absolute right-0 mt-2 w-56 bg-white border border-slate-200 rounded-2xl shadow-xl py-2 z-50">
                    {currentUserAccount ? (
                      <>
                        <div className="px-4 py-2.5 border-b border-slate-100">
                          <p className="text-xs font-extrabold text-slate-900 truncate">
                            {currentUserAccount.name}
                          </p>
                          <p className="text-[11px] text-slate-500 truncate">
                            {currentUserAccount.email}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setIsUserMenuOpen(false);
                            handleUserLogout();
                          }}
                          className="w-full px-4 py-2.5 text-left text-xs font-bold text-rose-600 hover:bg-rose-50 flex items-center gap-2 transition cursor-pointer"
                        >
                          <LogOut className="w-4 h-4" />
                          <span>Logout</span>
                        </button>
                      </>
                    ) : (
                      <>
                        <div className="px-4 py-2 border-b border-slate-100">
                          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                            Customer Account
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setIsUserMenuOpen(false);
                            setUserAuthError('');
                            setUserAuthMode('login');
                            setIsUserAuthModalOpen(true);
                          }}
                          className="w-full px-4 py-2.5 text-left text-xs sm:text-sm font-bold text-slate-800 hover:bg-blue-50 hover:text-blue-600 flex items-center gap-2.5 transition cursor-pointer"
                        >
                          <User className="w-4 h-4 text-blue-600" />
                          <span>Login</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setIsUserMenuOpen(false);
                            setUserAuthError('');
                            setUserAuthMode('register');
                            setIsUserAuthModalOpen(true);
                          }}
                          className="w-full px-4 py-2.5 text-left text-xs sm:text-sm font-bold text-slate-800 hover:bg-blue-50 hover:text-blue-600 flex items-center gap-2.5 transition cursor-pointer"
                        >
                          <UserPlus className="w-4 h-4 text-emerald-600" />
                          <span>Register</span>
                        </button>
                      </>
                    )}
                  </div>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              className="relative inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-md shadow-blue-600/20 transition cursor-pointer"
            >
              <ShoppingCart className="w-4 h-4" />
              <span>Cart</span>
              <span className="inline-flex items-center justify-center min-w-[22px] h-[22px] px-1.5 rounded-full bg-amber-400 text-slate-900 text-xs font-extrabold">
                {cartCount}
              </span>
            </button>
          </div>
        </div>

        <div className="md:hidden px-4 pb-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search products in Shoperz..."
              className="w-full pl-10 pr-8 py-2 bg-slate-100 border border-slate-200 rounded-full text-sm outline-none focus:bg-white focus:border-blue-600"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        <section className="relative overflow-hidden text-white min-h-[420px] sm:min-h-[480px] flex flex-col justify-between bg-slate-950">
          <div className="absolute inset-0 grid grid-cols-2 md:grid-cols-4 pointer-events-none select-none">
            {bgProductImages.map((imgUrl, idx) => (
              <div
                key={`${heroSlide.id}-bg-${idx}`}
                className="relative w-full h-full overflow-hidden border-r border-white/10 last:border-r-0"
              >
                <img
                  src={imgUrl}
                  alt={`${heroSlide.title} product ${idx + 1}`}
                  className="w-full h-full object-cover scale-105 transition-transform duration-700"
                />
              </div>
            ))}
          </div>

          <div
            className={`absolute inset-0 bg-gradient-to-r ${heroSlide.gradient} opacity-85 mix-blend-multiply pointer-events-none`}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/55 to-slate-950/45 pointer-events-none" />

          <div className="relative z-10 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 my-auto">
            <div className="max-w-2xl space-y-5">
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-amber-400 text-slate-900 text-xs font-extrabold uppercase tracking-wider shadow-md">
                <Zap className="w-3.5 h-3.5 fill-slate-900" />
                {heroSlide.badge}
              </span>

              <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight drop-shadow-md">
                {heroSlide.title}
              </h1>

              <p className="text-base sm:text-lg text-white/95 max-w-xl leading-relaxed drop-shadow-xs">
                {heroSlide.subtitle}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <a
                  href="#products"
                  onClick={() => setSelectedCategory(heroSlide.categoryTarget)}
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-amber-400 hover:bg-amber-300 text-slate-900 font-bold text-sm shadow-lg transition"
                >
                  <span>{heroSlide.ctaText}</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory('Electronics');
                    document.getElementById('products')?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-white/15 hover:bg-white/25 border border-white/25 text-white font-semibold text-sm backdrop-blur-xs transition cursor-pointer"
                >
                  <span>Explore Electronics</span>
                </button>
              </div>
            </div>
          </div>

          <button
            type="button"
            aria-label="Previous hero banner"
            onClick={() =>
              setActiveBannerIdx(
                (prev) => (prev - 1 + PROMO_BANNERS.length) % PROMO_BANNERS.length
              )
            }
            className="hidden sm:flex z-20 absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-slate-950/45 hover:bg-slate-950/70 border border-white/20 text-white items-center justify-center transition cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            aria-label="Next hero banner"
            onClick={() =>
              setActiveBannerIdx((prev) => (prev + 1) % PROMO_BANNERS.length)
            }
            className="hidden sm:flex z-20 absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-slate-950/45 hover:bg-slate-950/70 border border-white/20 text-white items-center justify-center transition cursor-pointer"
          >
            <ChevronRight className="w-5 h-5" />
          </button>

          <div className="relative z-20 pb-5 flex items-center justify-center gap-2">
            {PROMO_BANNERS.map((b, idx) => (
              <button
                key={b.id}
                type="button"
                aria-label={`Banner slide ${idx + 1}`}
                onClick={() => setActiveBannerIdx(idx)}
                className={`h-2.5 rounded-full transition-all cursor-pointer ${
                  activeBannerIdx === idx
                    ? 'w-8 bg-amber-300'
                    : 'w-2.5 bg-white/50 hover:bg-white/80'
                }`}
              />
            ))}
          </div>
        </section>

        {/* Feature Highlights Strip */}
        <section className="bg-white border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                <Truck className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-900">Fast Delivery</p>
                <p className="text-xs text-slate-500">Free over ৳1,500</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-900">100% Authentic</p>
                <p className="text-xs text-slate-500">Official warranty</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                <CreditCard className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-900">Easy Payment</p>
                <p className="text-xs text-slate-500">COD, bKash, Nagad & Card</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
                <Package className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-900">7-Day Returns</p>
                <p className="text-xs text-slate-500">Hassle-free exchange</p>
              </div>
            </div>
          </div>
        </section>

        {/* Category Filter & Products Section */}
        <section id="products" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
            <div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                Featured Products
              </h2>
              <p className="text-sm text-slate-500 mt-1">
                Browse top-rated items handpicked for you
              </p>
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="sort-select" className="text-xs font-semibold text-slate-600">
                Sort By:
              </label>
              <select
                id="sort-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-sm font-semibold text-slate-800 outline-none focus:border-blue-600 cursor-pointer"
              >
                <option value="featured">Popular</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="rating">Top Rated</option>
              </select>
            </div>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-4 mb-6">
            {CATEGORIES.map((category) => {
              const isActive = selectedCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => setSelectedCategory(category)}
                  className={`px-4 py-2 rounded-full text-sm font-semibold whitespace-nowrap transition cursor-pointer ${
                    isActive
                      ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20'
                      : 'bg-white text-slate-700 border border-slate-200 hover:bg-blue-50 hover:text-blue-600'
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>

          {filteredProducts.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center shadow-sm">
              <p className="text-lg font-bold text-slate-900 mb-1">No products found</p>
              <p className="text-sm text-slate-500 mb-5">
                Try another search keyword or reset your category filter.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('All');
                  setSearchQuery('');
                }}
                className="px-5 py-2.5 rounded-full bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 transition cursor-pointer"
              >
                Show All Products
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {filteredProducts.map((product) => {
                const isLiked = wishlist.includes(product.id);
                return (
                  <article
                    key={product.id}
                    className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col justify-between group hover:shadow-xl hover:border-blue-200 transition duration-300"
                  >
                    <div>
                      <div className="relative aspect-[4/3] bg-slate-100 overflow-hidden">
                        <img
                          src={product.image}
                          alt={product.name}
                          onClick={() => setSelectedProduct(product)}
                          className="w-full h-full object-cover group-hover:scale-105 transition duration-500 cursor-pointer"
                        />
                        {product.discount && (
                          <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-rose-600 text-white text-[11px] font-bold shadow">
                            {product.discount}
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => toggleWishlist(product.id)}
                          aria-label="Toggle wishlist"
                          className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/90 hover:bg-white flex items-center justify-center shadow transition cursor-pointer"
                        >
                          <Heart
                            className={`w-4 h-4 ${
                              isLiked ? 'fill-rose-500 text-rose-500' : 'text-slate-600'
                            }`}
                          />
                        </button>
                      </div>

                      <div className="p-4">
                        <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                          <span className="font-semibold text-blue-600">{product.category}</span>
                          <span className="inline-flex items-center gap-1 font-semibold text-slate-700">
                            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                            {product.rating} ({product.reviews})
                          </span>
                        </div>

                        <h3
                          onClick={() => setSelectedProduct(product)}
                          className="font-bold text-slate-900 text-base line-clamp-1 hover:text-blue-600 transition cursor-pointer"
                        >
                          {product.name}
                        </h3>

                        <p className="text-xs text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                          {product.description}
                        </p>
                      </div>
                    </div>

                    <div className="p-4 pt-0 flex items-center justify-between gap-2">
                      <div>
                        {product.oldPrice && (
                          <span className="text-xs line-through text-slate-400 block">
                            {formatCurrency(product.oldPrice)}
                          </span>
                        )}
                        <span className="text-lg font-extrabold text-slate-900">
                          {formatCurrency(product.price)}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleAddToCart(product)}
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-sm transition cursor-pointer"
                      >
                        <ShoppingCart className="w-3.5 h-3.5" />
                        <span>Add to Cart</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-slate-900 text-slate-300 py-10 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-white font-extrabold text-lg">
            <ShoppingCart className="w-5 h-5 text-blue-400" />
            <span>Shoperz</span>
          </div>
          <p className="text-xs sm:text-sm text-slate-400">
            © {new Date().getFullYear()} Shoperz. All rights reserved.
            Developed By MD.RAKIBUL HASAN
          </p>
          <button
            type="button"
            onClick={() => {
              setAdminError('');
              setIsAdminModalOpen(true);
            }}
            className="text-xs font-semibold text-blue-400 hover:text-blue-300 underline underline-offset-4 cursor-pointer"
          >
            Admin Dashboard
          </button>
        </div>
      </footer>

      {/* Product Detail Modal */}
      {selectedProduct && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setSelectedProduct(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-2xl w-full overflow-hidden shadow-2xl grid grid-cols-1 md:grid-cols-2"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-slate-100 aspect-square md:aspect-auto">
              <img
                src={selectedProduct.image}
                alt={selectedProduct.name}
                className="w-full h-full object-cover"
              />
            </div>

            <div className="p-6 sm:p-7 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="px-2.5 py-1 rounded-full bg-blue-50 text-blue-600 text-xs font-bold">
                    {selectedProduct.category}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedProduct(null)}
                    className="p-1.5 rounded-full text-slate-400 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <h3 className="text-xl font-extrabold text-slate-900 mb-2">
                  {selectedProduct.name}
                </h3>

                <div className="flex items-center gap-2 text-xs text-slate-600 mb-4">
                  <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                  <span className="font-bold">{selectedProduct.rating}</span>
                  <span>({selectedProduct.reviews} verified reviews)</span>
                </div>

                <div className="flex items-baseline gap-2.5 mb-4">
                  <span className="text-2xl font-extrabold text-blue-600">
                    {formatCurrency(selectedProduct.price)}
                  </span>
                  {selectedProduct.oldPrice && (
                    <span className="text-sm line-through text-slate-400">
                      {formatCurrency(selectedProduct.oldPrice)}
                    </span>
                  )}
                </div>

                <p className="text-sm text-slate-600 leading-relaxed mb-6">
                  {selectedProduct.description}
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  handleAddToCart(selectedProduct);
                  setSelectedProduct(null);
                }}
                className="w-full py-3.5 px-5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-blue-600/20 transition cursor-pointer"
              >
                <ShoppingCart className="w-4 h-4" />
                <span>Add to Cart — {formatCurrency(selectedProduct.price)}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Slide-Over Shopping Cart Drawer */}
      {isCartOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex justify-end"
          onClick={() => setIsCartOpen(false)}
        >
          <div
            className="w-full max-w-md bg-white h-full flex flex-col shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-2">
                <ShoppingCart className="w-5 h-5 text-blue-600" />
                <h2 className="text-lg font-extrabold text-slate-900">Your Cart ({cartCount})</h2>
              </div>
              <button
                type="button"
                onClick={() => setIsCartOpen(false)}
                className="p-2 rounded-full text-slate-500 hover:bg-slate-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {cart.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-12">
                  <div className="w-16 h-16 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center mb-4">
                    <ShoppingCart className="w-7 h-7" />
                  </div>
                  <p className="text-base font-bold text-slate-900 mb-1">Your cart is empty</p>
                  <p className="text-xs text-slate-500 mb-6">
                    Looks like you haven’t added anything to your cart yet.
                  </p>
                  <button
                    type="button"
                    onClick={() => setIsCartOpen(false)}
                    className="px-5 py-2.5 rounded-full bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 transition cursor-pointer"
                  >
                    Start Shopping
                  </button>
                </div>
              ) : (
                cart.map((item) => (
                  <div
                    key={item.id}
                    className="flex gap-3.5 p-3 rounded-2xl bg-slate-50 border border-slate-200"
                  >
                    <img
                      src={item.image}
                      alt={item.name}
                      className="w-20 h-20 rounded-xl object-cover bg-white shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="text-sm font-bold text-slate-900 line-clamp-1">
                          {item.name}
                        </h4>
                        <button
                          type="button"
                          onClick={() => handleRemoveFromCart(item.id)}
                          className="text-slate-400 hover:text-rose-500 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <p className="text-sm font-extrabold text-blue-600 mt-0.5">
                        {formatCurrency(item.price)}
                      </p>

                      <div className="flex items-center gap-2 mt-2.5">
                        <button
                          type="button"
                          onClick={() => handleUpdateQty(item.id, -1)}
                          className="w-7 h-7 rounded-lg bg-white border border-slate-200 flex items-center justify-center hover:bg-slate-100 cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="text-xs font-bold w-6 text-center">{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => handleUpdateQty(item.id, 1)}
                          className="w-7 h-7 rounded-lg bg-white border border-slate-200 flex items-center justify-center hover:bg-slate-100 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {cart.length > 0 && (
              <div className="p-6 border-t border-slate-200 bg-slate-50 space-y-3">
                <div className="flex justify-between text-xs text-slate-600">
                  <span>Subtotal</span>
                  <span className="font-bold text-slate-900">{formatCurrency(cartSubtotal)}</span>
                </div>
                <div className="flex justify-between text-xs text-slate-600">
                  <span>Delivery Charge</span>
                  <span className="font-bold text-emerald-600">
                    {shippingFee === 0 ? 'FREE' : formatCurrency(shippingFee)}
                  </span>
                </div>
                <div className="flex justify-between text-base font-extrabold text-slate-900 pt-2 border-t border-slate-200">
                  <span>Total</span>
                  <span className="text-blue-600">{formatCurrency(cartTotal)}</span>
                </div>
                <button
                  type="button"
                  onClick={handleOpenCheckout}
                  className="w-full py-3.5 px-5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-blue-600/20 transition cursor-pointer"
                >
                  <span>Proceed to Checkout</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Checkout Modal */}
      {isCheckoutOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => !isPlacingOrder && setIsCheckoutOpen(false)}
        >
          <div
            className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="text-xl font-extrabold text-slate-900">Complete Your Order</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Fill in your delivery information below
                </p>
              </div>
              <button
                type="button"
                disabled={isPlacingOrder}
                onClick={() => setIsCheckoutOpen(false)}
                className="p-2 rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {checkoutError && (
              <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{checkoutError}</span>
              </div>
            )}

            <form onSubmit={handlePlaceOrder} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Enter your full name"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-blue-600 text-sm outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Phone Number *
                </label>
                <input
                  type="tel"
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="e.g. 017XXXXXXXX"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-blue-600 text-sm outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Delivery Address *
                </label>
                <textarea
                  rows={2}
                  required
                  value={customerAddress}
                  onChange={(e) => setCustomerAddress(e.target.value)}
                  placeholder="House, Road, Area, District"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-blue-600 text-sm outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Payment Method
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-blue-600 text-sm font-semibold bg-white outline-none cursor-pointer"
                >
                  {PAYMENT_METHODS.map((method) => (
                    <option key={method} value={method}>
                      {method}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Order Note (Optional)
                </label>
                <input
                  type="text"
                  value={customerNotes}
                  onChange={(e) => setCustomerNotes(e.target.value)}
                  placeholder="Any special instruction for delivery"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-blue-600 text-sm outline-none"
                />
              </div>

              <div className="p-4 rounded-2xl bg-blue-50 border border-blue-100 flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700">
                  Payable Total ({cartCount} items)
                </span>
                <span className="text-xl font-extrabold text-blue-600">
                  {formatCurrency(cartTotal)}
                </span>
              </div>

              <button
                type="submit"
                disabled={isPlacingOrder}
                className="w-full py-3.5 px-5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-bold text-sm shadow-lg shadow-blue-600/20 transition cursor-pointer"
              >
                {isPlacingOrder ? 'Placing Order...' : 'Confirm Order'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Order Confirmation Receipt Modal */}
      {confirmedOrder && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setConfirmedOrder(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-md w-full p-7 text-center shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 className="w-9 h-9" />
            </div>
            <h2 className="text-2xl font-extrabold text-slate-900 mb-1">Order Placed!</h2>
            <p className="text-xs text-slate-500 mb-5">
              Thank you for shopping with Shoperz. Your order has been received.
            </p>

            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 text-left text-xs space-y-2 mb-6">
              <div className="flex justify-between">
                <span className="text-slate-500">Order ID:</span>
                <span className="font-mono font-bold text-blue-600">
                  {confirmedOrder.orderNumber}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Customer:</span>
                <span className="font-bold text-slate-900">{confirmedOrder.customerName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Payment:</span>
                <span className="font-semibold text-slate-800">{confirmedOrder.paymentMethod}</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-slate-200">
                <span className="font-bold text-slate-700">Total Paid:</span>
                <span className="font-extrabold text-blue-600 text-sm">
                  {formatCurrency(confirmedOrder.total)}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setConfirmedOrder(null)}
              className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm transition cursor-pointer"
            >
              Continue Shopping
            </button>
          </div>
        </div>
      )}

      {/* User Login & Register Modal */}
      {isUserAuthModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setIsUserAuthModalOpen(false)}
        >
          <div
            className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-xl font-extrabold text-slate-900">
                  {userAuthMode === 'login' ? 'Customer Login' : 'Create Shoperz Account'}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {userAuthMode === 'login'
                    ? 'Sign in with your User ID / Email'
                    : 'Register to save your delivery details & shop faster'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsUserAuthModalOpen(false)}
                className="p-2 rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1.5 bg-slate-100 p-1 rounded-xl mb-5">
              <button
                type="button"
                onClick={() => {
                  setUserAuthError('');
                  setUserAuthMode('login');
                }}
                className={`py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                  userAuthMode === 'login'
                    ? 'bg-white text-blue-600 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Login
              </button>
              <button
                type="button"
                onClick={() => {
                  setUserAuthError('');
                  setUserAuthMode('register');
                }}
                className={`py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                  userAuthMode === 'register'
                    ? 'bg-white text-blue-600 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Register
              </button>
            </div>

            {userAuthError && (
              <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{userAuthError}</span>
              </div>
            )}

            <form onSubmit={handleUserAuthSubmit} className="space-y-3.5">
              {userAuthMode === 'register' && (
                <>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={authName}
                      onChange={(e) => setAuthName(e.target.value)}
                      placeholder="Your full name"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-blue-600 text-sm outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Phone Number *
                    </label>
                    <input
                      type="tel"
                      required
                      value={authPhone}
                      onChange={(e) => setAuthPhone(e.target.value)}
                      placeholder="01XXXXXXXXX"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-blue-600 text-sm outline-none"
                    />
                  </div>
                </>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  User ID or Email *
                </label>
                <input
                  type="text"
                  required
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  placeholder="Enter user ID or email"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-blue-600 text-sm outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Password *</label>
                <input
                  type="password"
                  required
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  placeholder="Enter password"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-blue-600 text-sm outline-none"
                />
              </div>

              {userAuthMode === 'register' && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Default Delivery Address (Optional)
                  </label>
                  <input
                    type="text"
                    value={authAddress}
                    onChange={(e) => setAuthAddress(e.target.value)}
                    placeholder="House, Road, Area, District"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-blue-600 text-sm outline-none"
                  />
                </div>
              )}

              <button
                type="submit"
                className="w-full py-3.5 px-5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm shadow-md transition mt-2 cursor-pointer"
              >
                {userAuthMode === 'login' ? 'Login Now' : 'Create Account'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Admin Dashboard Modal (@pranta1) */}
      {isAdminModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
          onClick={() => setIsAdminModalOpen(false)}
        >
          <div
            className="bg-white rounded-3xl w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 bg-gradient-to-r from-blue-700 to-indigo-700 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Lock className="w-5 h-5 text-amber-300" />
                <div>
                  <h2 className="text-base sm:text-lg font-bold">Shoperz Admin Panel</h2>
                  <p className="text-xs text-blue-100">
                    {isAdminAuthenticated
                      ? 'Logged in as @pranta1 • Manage customer orders'
                      : 'Restricted Admin Access'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {isAdminAuthenticated && (
                  <button
                    type="button"
                    onClick={() => setIsAdminAuthenticated(false)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-bold transition cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Logout</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsAdminModalOpen(false)}
                  className="p-1.5 rounded-lg hover:bg-white/20 transition cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {!isAdminAuthenticated ? (
              <div className="p-6 sm:p-10 flex items-center justify-center flex-1">
                <form
                  onSubmit={handleAdminLogin}
                  className="max-w-sm w-full bg-slate-50 border border-slate-200 rounded-2xl p-6 space-y-4"
                >
                  <div className="text-center">
                    <h3 className="text-lg font-extrabold text-slate-900">Admin Login</h3>
                    <p className="text-xs text-slate-500 mt-1">
                      Enter admin password to view & manage orders
                    </p>
                  </div>

                  {adminError && (
                    <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
                      {adminError}
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Admin Password
                    </label>
                    <input
                      type="password"
                      value={adminPasscode}
                      onChange={(e) => setAdminPasscode(e.target.value)}
                      placeholder="Enter password"
                      autoFocus
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 focus:border-blue-600 text-sm outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm transition cursor-pointer"
                  >
                    Login to Dashboard
                  </button>
                </form>
              </div>
            ) : (
              <div className="p-5 sm:p-6 overflow-y-auto space-y-6 flex-1">
                <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
                  <button
                    type="button"
                    onClick={() => setAdminActiveTab('orders')}
                    className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
                      adminActiveTab === 'orders'
                        ? 'bg-blue-600 text-white shadow-sm'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    Customer Orders ({orders.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setAdminActiveTab('products')}
                    className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
                      adminActiveTab === 'products'
                        ? 'bg-blue-600 text-white shadow-sm'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    Add & Manage Products ({products.length})
                  </button>
                </div>

                {adminActiveTab === 'orders' ? (
                  <>
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                      <div className="bg-blue-50 border border-blue-100 rounded-2xl p-4">
                        <div className="flex items-center justify-between text-xs font-semibold text-blue-700 mb-1">
                          <span>Total Sales</span>
                          <TrendingUp className="w-4 h-4" />
                        </div>
                        <p className="text-xl font-extrabold text-slate-900">
                          {formatCurrency(adminMetrics.totalRevenue)}
                        </p>
                      </div>

                      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4">
                        <div className="flex items-center justify-between text-xs font-semibold text-slate-600 mb-1">
                          <span>Total Orders</span>
                          <Package className="w-4 h-4 text-blue-600" />
                        </div>
                        <p className="text-xl font-extrabold text-slate-900">
                          {adminMetrics.totalOrders}
                        </p>
                      </div>

                      <div className="bg-amber-50 border border-amber-100 rounded-2xl p-4">
                        <div className="flex items-center justify-between text-xs font-semibold text-amber-700 mb-1">
                          <span>Pending</span>
                          <Clock className="w-4 h-4" />
                        </div>
                        <p className="text-xl font-extrabold text-slate-900">
                          {adminMetrics.pendingCount}
                        </p>
                      </div>

                      <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-4">
                        <div className="flex items-center justify-between text-xs font-semibold text-emerald-700 mb-1">
                          <span>Delivered</span>
                          <Check className="w-4 h-4" />
                        </div>
                        <p className="text-xl font-extrabold text-slate-900">
                          {adminMetrics.deliveredCount}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
                        {['All', ...ORDER_STATUSES].map((status) => (
                          <button
                            key={status}
                            type="button"
                            onClick={() => setAdminFilterStatus(status)}
                            className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                              adminFilterStatus === status
                                ? 'bg-blue-600 text-white'
                                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                            }`}
                          >
                            {status}
                          </button>
                        ))}
                      </div>

                      <div className="relative w-full sm:w-64">
                        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={adminSearch}
                          onChange={(e) => setAdminSearch(e.target.value)}
                          placeholder="Search order ID, name, phone..."
                          className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs outline-none focus:border-blue-600"
                        />
                      </div>
                    </div>

                    {ordersLoading ? (
                      <div className="py-12 text-center text-sm text-slate-500">
                        Loading orders...
                      </div>
                    ) : filteredAdminOrders.length === 0 ? (
                      <div className="py-12 text-center bg-slate-50 rounded-2xl border border-slate-200">
                        <p className="text-sm font-bold text-slate-800">No orders found</p>
                        <p className="text-xs text-slate-500 mt-1">
                          New orders placed by customers will appear here automatically.
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {filteredAdminOrders.map((ord) => (
                          <div
                            key={ord.id}
                            className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4 shadow-xs"
                          >
                            <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                              <div className="space-y-1.5">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="font-mono text-xs font-extrabold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-lg">
                                    {ord.orderNumber || ord.id}
                                  </span>
                                  <span
                                    className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${getStatusBadgeStyle(
                                      ord.status
                                    )}`}
                                  >
                                    {ord.status || 'Pending'}
                                  </span>
                                  {ord.paymentMethod && (
                                    <span className="text-[11px] font-semibold bg-slate-100 text-slate-700 px-2.5 py-0.5 rounded-md">
                                      {ord.paymentMethod}
                                    </span>
                                  )}
                                  {ord.createdAtMs && (
                                    <span className="text-[11px] text-slate-400">
                                      {new Date(ord.createdAtMs).toLocaleString()}
                                    </span>
                                  )}
                                </div>

                                <p className="text-sm font-bold text-slate-900">
                                  Customer: {ord.customerName}{' '}
                                  <span className="font-semibold text-blue-600">
                                    ({ord.customerPhone})
                                  </span>
                                </p>
                                <p className="text-xs text-slate-600">
                                  <span className="font-semibold text-slate-700">Address:</span>{' '}
                                  {ord.customerAddress}
                                </p>
                                {ord.customerNotes && (
                                  <p className="text-xs italic text-amber-700 bg-amber-50 px-2.5 py-1 rounded-lg inline-block">
                                    Customer Note: {ord.customerNotes}
                                  </p>
                                )}
                              </div>

                              <div className="flex flex-wrap sm:flex-nowrap items-center justify-between lg:justify-end gap-3 shrink-0">
                                <div className="text-left lg:text-right mr-1">
                                  <p className="text-[11px] text-slate-400">Total Bill</p>
                                  <p className="text-lg font-extrabold text-blue-600">
                                    {formatCurrency(ord.total)}
                                  </p>
                                </div>

                                <select
                                  value={ord.status || 'Pending'}
                                  disabled={updatingOrderId === ord.id}
                                  onChange={(e) => handleOrderStatusChange(ord.id, e.target.value)}
                                  className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-800 outline-none focus:border-blue-600 cursor-pointer"
                                >
                                  {ORDER_STATUSES.map((st) => (
                                    <option key={st} value={st}>
                                      {st}
                                    </option>
                                  ))}
                                </select>

                                <button
                                  type="button"
                                  onClick={() => toggleOrderItemsVisibility(ord.id)}
                                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold transition cursor-pointer"
                                >
                                  {expandedOrderIds[ord.id] ? (
                                    <>
                                      <EyeOff className="w-3.5 h-3.5" />
                                      <span>Hide Items</span>
                                    </>
                                  ) : (
                                    <>
                                      <Eye className="w-3.5 h-3.5" />
                                      <span>
                                        View Items (
                                        {(ord.items || []).reduce(
                                          (s, i) => s + (i.quantity || 1),
                                          0
                                        )}
                                        )
                                      </span>
                                    </>
                                  )}
                                </button>

                                <button
                                  type="button"
                                  disabled={updatingOrderId === ord.id}
                                  onClick={() => handleDeleteOrder(ord.id)}
                                  title="Delete Order"
                                  className="p-2 rounded-xl border border-slate-200 text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>

                            {expandedOrderIds[ord.id] && (
                              <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3 space-y-2">
                                <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                                  Ordered Products (
                                  {(ord.items || []).reduce(
                                    (s, i) => s + (i.quantity || 1),
                                    0
                                  )}{' '}
                                  items):
                                </p>
                                <div className="divide-y divide-slate-200/70">
                                  {(ord.items || []).map((line, idx) => (
                                    <div
                                      key={`${ord.id}-${line.id || idx}`}
                                      className="py-2 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                                    >
                                      <div className="flex items-center gap-3 min-w-0">
                                        {line.image ? (
                                          <img
                                            src={line.image}
                                            alt={line.name}
                                            className="w-11 h-11 rounded-lg object-cover bg-white border border-slate-200 shrink-0"
                                          />
                                        ) : (
                                          <div className="w-11 h-11 rounded-lg bg-blue-100 text-blue-600 flex items-center justify-center shrink-0">
                                            <Package className="w-5 h-5" />
                                          </div>
                                        )}
                                        <div className="min-w-0">
                                          <p className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                                            {line.name}
                                          </p>
                                          <p className="text-[11px] text-slate-500">
                                            Unit Price: {formatCurrency(line.price)} ×{' '}
                                            <span className="font-bold text-slate-800">
                                              {line.quantity} pcs
                                            </span>
                                          </p>
                                        </div>
                                      </div>

                                      <div className="text-right shrink-0">
                                        <span className="text-xs sm:text-sm font-extrabold text-slate-900">
                                          {formatCurrency(
                                            (line.price || 0) * (line.quantity || 1)
                                          )}
                                        </span>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                ) : (
                  <div className="space-y-6">
                    <form
                      onSubmit={handleAdminAddProduct}
                      className="bg-slate-50 border border-slate-200 rounded-2xl p-5 space-y-4"
                    >
                      <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                        <Plus className="w-4 h-4 text-blue-600" />
                        <span>Add New Product to Store</span>
                      </h3>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">
                            Product Name *
                          </label>
                          <input
                            type="text"
                            required
                            value={newProdName}
                            onChange={(e) => setNewProdName(e.target.value)}
                            placeholder="e.g. Smart Fitness Band"
                            className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs outline-none focus:border-blue-600"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">
                            Category *
                          </label>
                          <select
                            value={newProdCategory}
                            onChange={(e) => setNewProdCategory(e.target.value)}
                            className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold outline-none focus:border-blue-600 cursor-pointer"
                          >
                            {CATEGORIES.filter((c) => c !== 'All').map((cat) => (
                              <option key={cat} value={cat}>
                                {cat}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">
                            Selling Price (৳) *
                          </label>
                          <input
                            type="number"
                            step="0.01"
                            min="0.1"
                            required
                            value={newProdPrice}
                            onChange={(e) => setNewProdPrice(e.target.value)}
                            placeholder="e.g. 1290.00"
                            className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs outline-none focus:border-blue-600"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">
                            Old Price (৳) (Optional)
                          </label>
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            value={newProdOldPrice}
                            onChange={(e) => setNewProdOldPrice(e.target.value)}
                            placeholder="e.g. 1590.00"
                            className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs outline-none focus:border-blue-600"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">
                            Discount Badge (Optional)
                          </label>
                          <input
                            type="text"
                            value={newProdDiscount}
                            onChange={(e) => setNewProdDiscount(e.target.value)}
                            placeholder="e.g. 20% OFF"
                            className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs outline-none focus:border-blue-600"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">
                            Product Photo (Upload or URL)
                          </label>
                          <div className="space-y-2">
                            <label className="w-full px-3 py-2 rounded-xl bg-white border border-dashed border-blue-300 hover:border-blue-600 text-xs font-bold text-blue-700 flex items-center justify-center gap-2 cursor-pointer transition">
                              <ImageIcon className="w-3.5 h-3.5" />
                              <span>Upload Photo from Device</span>
                              <input
                                type="file"
                                accept="image/*"
                                onChange={handleProductImageFileChange}
                                className="hidden"
                              />
                            </label>
                            <input
                              type="text"
                              value={newProdImage.startsWith('data:') ? '' : newProdImage}
                              onChange={(e) => setNewProdImage(e.target.value)}
                              placeholder="Or paste image URL (https://...)"
                              className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs outline-none focus:border-blue-600"
                            />
                            {newProdImage && (
                              <div className="flex items-center justify-between gap-2 bg-white border border-slate-200 rounded-xl p-2">
                                <div className="flex items-center gap-2 min-w-0">
                                  <img
                                    src={newProdImage}
                                    alt="Preview"
                                    className="w-10 h-10 rounded-lg object-cover shrink-0"
                                  />
                                  <span className="text-[11px] font-semibold text-emerald-700 truncate">
                                    Photo ready
                                  </span>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => setNewProdImage('')}
                                  className="text-[11px] font-bold text-rose-600 hover:underline cursor-pointer shrink-0"
                                >
                                  Remove
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Short Description
                        </label>
                        <input
                          type="text"
                          value={newProdDesc}
                          onChange={(e) => setNewProdDesc(e.target.value)}
                          placeholder="Write key product features..."
                          className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs outline-none focus:border-blue-600"
                        />
                      </div>

                      <button
                        type="submit"
                        className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-sm transition cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Add Product</span>
                      </button>
                    </form>

                    <div className="space-y-3">
                      <h3 className="text-sm font-extrabold text-slate-900">
                        Store Products ({products.length})
                      </h3>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {products.map((prod) => (
                          <div
                            key={prod.id}
                            className="bg-white border border-slate-200 rounded-2xl p-3 flex items-center justify-between gap-3"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <img
                                src={prod.image}
                                alt={prod.name}
                                className="w-14 h-14 rounded-xl object-cover bg-slate-100 shrink-0"
                              />
                              <div className="min-w-0">
                                <span className="text-[10px] font-bold uppercase text-blue-600">
                                  {prod.category}
                                </span>
                                <h4 className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                                  {prod.name}
                                </h4>
                                <p className="text-xs font-extrabold text-slate-700">
                                  {formatCurrency(prod.price)}
                                </p>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => handleAdminDeleteProduct(prod.id, prod.name)}
                              title="Delete Product"
                              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white text-xs font-bold transition shrink-0 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Delete</span>
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Floating Toast */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white text-xs sm:text-sm font-semibold px-4 py-3 rounded-xl shadow-xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <StoreErrorBoundary>
      <ShoperzStorefrontApp />
    </StoreErrorBoundary>
  );
}