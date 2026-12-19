import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { ProtectedRoute } from './components/common/ProtectedRoute';
import { Layout } from './components/layout/Layout';
import { Login } from './pages/Login';
import { ResetPassword } from './pages/ResetPassword';
import { Dashboard } from './pages/Dashboard';

const Products = lazy(() => import('./pages/Products').then((m) => ({ default: m.Products })));
const ProductForm = lazy(() => import('./pages/ProductForm').then((m) => ({ default: m.ProductForm })));
const Reviews = lazy(() => import('./pages/Reviews').then((m) => ({ default: m.Reviews })));
const Carousel = lazy(() => import('./pages/Carousel').then((m) => ({ default: m.Carousel })));
const Catalogue = lazy(() => import('./pages/Catalogue').then((m) => ({ default: m.Catalogue })));
const SubCatalogue = lazy(() => import('./pages/SubCatalogue').then((m) => ({ default: m.SubCatalogue })));
const Branding = lazy(() => import('./pages/Branding').then((m) => ({ default: m.Branding })));
const RetailPartners = lazy(() => import('./pages/RetailPartners').then((m) => ({ default: m.RetailPartners })));
const Users = lazy(() => import('./pages/Users').then((m) => ({ default: m.Users })));

const PageFallback = () => (
  <div className="flex items-center justify-center min-h-[200px]">
    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500" />
  </div>
);

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route
              path="/"
              element={
                <ProtectedRoute>
                  <Layout>
                    <Dashboard />
                  </Layout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/products"
              element={
                <ProtectedRoute>
                  <Layout>
                    <Suspense fallback={<PageFallback />}>
                      <Products />
                    </Suspense>
                  </Layout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/products/new"
              element={
                <ProtectedRoute>
                  <Layout>
                    <Suspense fallback={<PageFallback />}>
                      <ProductForm />
                    </Suspense>
                  </Layout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/products/:id"
              element={
                <ProtectedRoute>
                  <Layout>
                    <Suspense fallback={<PageFallback />}>
                      <ProductForm />
                    </Suspense>
                  </Layout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/carousel"
              element={
                <ProtectedRoute>
                  <Layout>
                    <Suspense fallback={<PageFallback />}>
                      <Carousel />
                    </Suspense>
                  </Layout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/catalogue"
              element={
                <ProtectedRoute>
                  <Layout>
                    <Suspense fallback={<PageFallback />}>
                      <Catalogue />
                    </Suspense>
                  </Layout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/sub-catalogue"
              element={
                <ProtectedRoute>
                  <Layout>
                    <Suspense fallback={<PageFallback />}>
                      <SubCatalogue />
                    </Suspense>
                  </Layout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/reviews"
              element={
                <ProtectedRoute>
                  <Layout>
                    <Suspense fallback={<PageFallback />}>
                      <Reviews />
                    </Suspense>
                  </Layout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/users"
              element={
                <ProtectedRoute>
                  <Layout>
                    <Suspense fallback={<PageFallback />}>
                      <Users />
                    </Suspense>
                  </Layout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/retail-partners"
              element={
                <ProtectedRoute>
                  <Layout>
                    <Suspense fallback={<PageFallback />}>
                      <RetailPartners />
                    </Suspense>
                  </Layout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/branding"
              element={
                <ProtectedRoute>
                  <Layout>
                    <Suspense fallback={<PageFallback />}>
                      <Branding />
                    </Suspense>
                  </Layout>
                </ProtectedRoute>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
