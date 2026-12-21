import { motion } from 'framer-motion'
import { HashRouter, Route, Routes, useLocation } from 'react-router-dom'
import { ParticleLayer } from './fx/particles'
import { JellyScroll, LiquidDefs, PageRoad, ShatterHost, SilkTransition } from './fx/scenes'
import GroupPage from './pages/GroupPage'
import Home from './pages/Home'

function Shell() {
  const loc = useLocation()
  return (
    <>
      <div className="aurora" aria-hidden><i /><i /><i /><i /></div>
      <LiquidDefs />
      <PageRoad />
      <JellyScroll>
        <motion.main key={loc.pathname} initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.45, delay: 0.25 }}>
          <Routes location={loc}>
            <Route path="/" element={<Home />} />
            <Route path="/g/:id" element={<GroupPage />} />
            <Route path="*" element={<Home />} />
          </Routes>
        </motion.main>
      </JellyScroll>
      <SilkTransition routeKey={loc.pathname} />
      <ShatterHost />
      <ParticleLayer />
    </>
  )
}

export default function App() {
  return (
    <HashRouter>
      <Shell />
    </HashRouter>
  )
}
