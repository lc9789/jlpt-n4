import { NavLink, Route, Routes } from 'react-router-dom'
import { AdjectivesPage } from './pages/AdjectivesPage'
import { AdverbsPage } from './pages/AdverbsPage'
import { AllWordsPage } from './pages/AllWordsPage'
import { CustomListPage } from './pages/CustomListPage'
import { VerbsPage } from './pages/VerbsPage'
import './styles.css'

const navClass = ({ isActive }: { isActive: boolean }) =>
  isActive ? 'nav-link active' : 'nav-link'

export default function App() {
  return (
    <div className="app">
      <div className="bg-wash" aria-hidden="true" />
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark">語</span>
          <div>
            <p className="brand-name">JLPT 词本</p>
            <p className="brand-tag">N4 · N5</p>
          </div>
        </div>
        <nav className="nav">
          <NavLink to="/" end className={navClass}>
            全部
          </NavLink>
          <NavLink to="/verbs" className={navClass}>
            动词
          </NavLink>
          <NavLink to="/adjectives" className={navClass}>
            形容词
          </NavLink>
          <NavLink to="/adverbs" className={navClass}>
            副词
          </NavLink>
          <NavLink to="/custom" className={navClass}>
            自选
          </NavLink>
        </nav>
      </header>

      <main className="main">
        <Routes>
          <Route path="/" element={<AllWordsPage />} />
          <Route path="/verbs" element={<VerbsPage />} />
          <Route path="/adjectives" element={<AdjectivesPage />} />
          <Route path="/adverbs" element={<AdverbsPage />} />
          <Route path="/custom" element={<CustomListPage />} />
        </Routes>
      </main>
    </div>
  )
}
