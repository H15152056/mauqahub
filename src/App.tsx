/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BrowserRouter, Route, Routes, useParams } from 'react-router-dom';
import { FloatingAiWidget } from './components/FloatingAiWidget';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { AiAssistantProvider } from './context/AiAssistantContext';
import { getFieldBySlug } from './data/careerFields';
import { AboutPage } from './pages/AboutPage';
import { AdminPage } from './pages/AdminPage';
import { AiAssistantPage } from './pages/AiAssistantPage';
import { CategoryPage } from './pages/CategoryPage';
import { FieldsDirectoryPage } from './pages/FieldsDirectoryPage';
import { HomePage } from './pages/HomePage';
import { JobDetailsPage } from './pages/JobDetailsPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { PakistanPortalsPage } from './pages/PakistanPortalsPage';

function JobsRouteResolver() {
  const { slugOrId } = useParams<{ slugOrId: string }>();
  const matchedField = getFieldBySlug(slugOrId);
  if (matchedField) {
    return <CategoryPage field={matchedField} />;
  }
  return <JobDetailsPage overrideId={slugOrId} />;
}

export default function App() {
  return (
    <BrowserRouter>
      <AiAssistantProvider>
        <div className="flex min-h-screen flex-col bg-[var(--mh-bg)] text-[var(--mh-text)]">
          <Header />
          <div className="flex-1">
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/fields" element={<FieldsDirectoryPage />} />
              <Route path="/pakistan-job-portals" element={<PakistanPortalsPage />} />
              <Route path="/ai-assistant" element={<AiAssistantPage />} />
              <Route path="/jobs/:slugOrId" element={<JobsRouteResolver />} />
              <Route path="/admin" element={<AdminPage />} />
              <Route
                path="*"
                element={
                  <NotFoundPage
                    title="Page not found"
                    message="The page you are looking for does not exist on MauqaHub."
                  />
                }
              />
            </Routes>
          </div>
          <Footer />
          <FloatingAiWidget />
        </div>
      </AiAssistantProvider>
    </BrowserRouter>
  );
}
