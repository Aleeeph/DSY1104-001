import { Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import { useAuth, rutaInicio } from './context/AuthContext.jsx';
import Login from './pages/Login.jsx';
import Registro from './pages/Registro.jsx';
import Catalogo from './pages/Catalogo.jsx';
import ProductoDetalle from './pages/ProductoDetalle.jsx';
import Carrito from './pages/Carrito.jsx';
import Checkout from './pages/Checkout.jsx';
import MisPedidos from './pages/MisPedidos.jsx';
import PedidoDetalle from './pages/PedidoDetalle.jsx';
import GestionPedidos from './pages/GestionPedidos.jsx';
import Inventario from './pages/Inventario.jsx';
import Usuarios from './pages/Usuarios.jsx';
import Reportes from './pages/Reportes.jsx';
import Ubicacion from './pages/Ubicacion.jsx';
import NoEncontrado from './pages/NoEncontrado.jsx';

function Inicio() {
  const { usuario } = useAuth();
  return <Navigate to={rutaInicio(usuario)} replace />;
}

const PERSONAL = ['Administrador', 'Vendedor'];

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        {/* Rutas públicas: solo inicio de sesión y registro */}
        <Route path="/login" element={<Login />} />
        <Route path="/registro" element={<Registro />} />

        {/* Rutas para cualquier usuario autenticado */}
        <Route element={<ProtectedRoute />}>
          <Route path="/" element={<Inicio />} />
          <Route path="/catalogo" element={<Catalogo />} />
          <Route path="/producto/:codigo" element={<ProductoDetalle />} />
          <Route path="/pedido/:id" element={<PedidoDetalle />} />
          <Route path="/ubicacion" element={<Ubicacion />} />
        </Route>

        {/* Solo clientes */}
        <Route element={<ProtectedRoute roles={['Cliente']} />}>
          <Route path="/carrito" element={<Carrito />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/mis-pedidos" element={<MisPedidos />} />
        </Route>

        {/* Vendedor y administrador */}
        <Route element={<ProtectedRoute roles={PERSONAL} />}>
          <Route path="/gestion/pedidos" element={<GestionPedidos />} />
          <Route path="/gestion/inventario" element={<Inventario />} />
        </Route>

        {/* Solo administrador */}
        <Route element={<ProtectedRoute roles={['Administrador']} />}>
          <Route path="/admin/usuarios" element={<Usuarios />} />
          <Route path="/admin/reportes" element={<Reportes />} />
        </Route>

        <Route path="*" element={<NoEncontrado />} />
      </Route>
    </Routes>
  );
}
