import React, { useState, useEffect, useMemo } from 'react';
import { BrowserRouter, Routes, Route, Link, useLocation } from 'react-router-dom';
import { jobsData } from './data/jobs';

/* --- Helper Utilities --- */

const calculateMatchScore = (job, prefs) => {
  if (!prefs) return 0;
  let score = 0;

  const roleKeywords = prefs.roleKeywords ? prefs.roleKeywords.toLowerCase().split(',').map(k => k.trim()).filter(k => k) : [];
  const userSkills = prefs.skills ? prefs.skills.toLowerCase().split(',').map(s => s.trim()).filter(s => s) : [];
  const prefLocations = Array.isArray(prefs.preferredLocations) ? prefs.preferredLocations : [];
  const prefModes = Array.isArray(prefs.preferredMode) ? prefs.preferredMode : [];

  // +25 if any roleKeyword appears in job.title
  if (roleKeywords.some(k => job.title.toLowerCase().includes(k))) score += 25;

  // +15 if any roleKeyword appears in job.description
  if (roleKeywords.some(k => job.description.toLowerCase().includes(k))) score += 15;

  // +15 if job.location matches preferredLocations
  if (prefLocations.includes(job.location)) score += 15;

  // +10 if job.mode matches preferredMode
  if (prefModes.includes(job.mode)) score += 10;

  // +10 if job.experience matches experienceLevel
  if (prefs.experienceLevel && job.experience === prefs.experienceLevel) score += 10;

  // +15 if overlap between job.skills and user.skills (any match)
  const jobSkillsLower = job.skills.map(s => s.toLowerCase());
  if (userSkills.some(s => jobSkillsLower.includes(s))) score += 15;

  // +5 if postedDaysAgo <= 2
  if (job.postedDaysAgo <= 2) score += 5;

  // +5 if source is LinkedIn
  if (job.source === 'LinkedIn') score += 5;

  return Math.min(score, 100);
};

const getScoreColor = (score) => {
  if (score >= 80) return { bg: '#E8F5E9', text: '#2E7D32', border: '#C8E6C9' }; // Green
  if (score >= 60) return { bg: '#FFF8E1', text: '#F57F17', border: '#FFECB3' }; // Amber
  if (score >= 40) return { bg: '#F5F5F5', text: '#616161', border: '#E0E0E0' }; // Neutral
  return { bg: '#FAFAFA', text: '#9E9E9E', border: '#EEEEEE' }; // Low
};

const parseSalary = (salaryStr) => {
  const lower = salaryStr.toLowerCase();
  const match = lower.match(/(\d+)/);
  if (!match) return 0;
  const num = parseInt(match[0], 10);
  if (lower.includes('lpa')) return num * 100000;
  if (lower.includes('month') || lower.includes('mo')) return num * 12000; // Approx annualized
  return num;
};

const getStatusColor = (status) => {
  switch (status) {
    case 'Applied': return { bg: '#E3F2FD', text: '#1565C0', border: '#BBDEFB' };
    case 'Rejected': return { bg: '#FFEBEE', text: '#C62828', border: '#FFCDD2' };
    case 'Selected': return { bg: '#E8F5E9', text: '#2E7D32', border: '#C8E6C9' };
    default: return { bg: 'rgba(17,17,17,0.05)', text: '#111111', border: 'var(--border-color)' };
  }
};


/* --- Components --- */

const JobModal = ({ job, onClose, matchScore }) => {
  if (!job) return null;
  const scoreStyle = getScoreColor(matchScore);

  return (
    <div style={{
      position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
      backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000
    }}>
      <div className="card" style={{ width: '600px', maxHeight: '80vh', overflowY: 'auto', position: 'relative' }}>
        <button onClick={onClose} style={{ position: 'absolute', top: '16px', right: '16px', background: 'none', border: 'none', fontSize: '24px', cursor: 'pointer' }}>&times;</button>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
          <h2 style={{ margin: 0 }}>{job.title}</h2>
          {matchScore > 0 && (
            <span style={{
              backgroundColor: scoreStyle.bg,
              color: scoreStyle.text,
              border: `1px solid ${scoreStyle.border}`,
              padding: '4px 8px',
              borderRadius: '4px',
              fontSize: '12px',
              fontWeight: '600'
            }}>
              {matchScore}% Match
            </span>
          )}
        </div>

        <h3 style={{ fontSize: '16px', color: 'var(--text-secondary)', marginBottom: '24px' }}>{job.company} • {job.location} ({job.mode})</h3>

        <div style={{ marginBottom: '24px' }}>
          <h4 style={{ fontSize: '14px', textTransform: 'uppercase', color: 'var(--text-secondary)', marginBottom: '8px' }}>Job Description</h4>
          <p>{job.description}</p>
        </div>

        <div style={{ marginBottom: '24px' }}>
          <h4 style={{ fontSize: '14px', textTransform: 'uppercase', color: 'var(--text-secondary)', marginBottom: '8px' }}>Key Skills</h4>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {job.skills.map(skill => (
              <span key={skill} style={{
                padding: '4px 12px',
                backgroundColor: 'rgba(17,17,17,0.05)',
                borderRadius: '100px',
                fontSize: '12px',
                fontWeight: '500'
              }}>
                {skill}
              </span>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', gap: '16px', marginTop: '32px' }}>
          <a href={job.applyUrl} target="_blank" rel="noopener noreferrer" className="btn btn-primary" style={{ flex: 1 }}>Apply Now</a>
          <button onClick={onClose} className="btn btn-secondary">Close</button>
        </div>
      </div>
    </div>
  );
};

const JobCard = ({ job, isSaved, onToggleSave, onView, matchScore, status, onStatusChange }) => {
  const timeDisplay = job.postedDaysAgo === 0 ? "Today" : job.postedDaysAgo === 1 ? "Yesterday" : `${job.postedDaysAgo} days ago`;
  const scoreStyle = getScoreColor(matchScore);
  const statusStyle = getStatusColor(status);

  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '12px', position: 'relative' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h3 style={{ fontSize: '18px', marginBottom: '4px' }}>{job.title}</h3>
          <div style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>
            {job.company} • {job.location} <span style={{ opacity: 0.5 }}>|</span> {job.mode}
          </div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <span style={{ fontSize: '12px', color: 'var(--text-secondary)', fontWeight: '500', display: 'block', marginBottom: '4px' }}>{timeDisplay}</span>
          {matchScore > 0 && (
            <div style={{
              backgroundColor: scoreStyle.bg,
              color: scoreStyle.text,
              border: `1px solid ${scoreStyle.border}`,
              fontSize: '11px',
              fontWeight: '700',
              padding: '2px 6px',
              borderRadius: '4px',
              display: 'inline-block'
            }}>
              {matchScore}%
            </div>
          )}
        </div>
      </div>

      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
        <span className="badge">{job.experience}</span>
        <span className="badge">{job.salaryRange}</span>
        <span className="badge" style={{ backgroundColor: '#E3F2FD', color: '#1565C0', border: '1px solid #BBDEFB' }}>{job.source}</span>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '4px' }}>
        <select
          value={status || 'Not Applied'}
          onChange={(e) => onStatusChange(job.id, e.target.value)}
          style={{
            padding: '4px 8px',
            borderRadius: '4px',
            border: `1px solid ${statusStyle.border}`,
            backgroundColor: statusStyle.bg,
            color: statusStyle.text,
            fontSize: '12px',
            fontWeight: '600',
            cursor: 'pointer',
            outline: 'none'
          }}
        >
          <option value="Not Applied">Not Applied</option>
          <option value="Applied">Applied</option>
          <option value="Rejected">Rejected</option>
          <option value="Selected">Selected</option>
        </select>
      </div>

      <div style={{ display: 'flex', gap: '12px', marginTop: '8px' }}>
        <button onClick={() => onView(job)} className="btn btn-secondary" style={{ flex: 1, padding: '8px' }}>View Details</button>
        <button
          onClick={() => onToggleSave(job.id)}
          className={`btn ${isSaved ? 'btn-secondary' : 'btn-secondary'}`}
          style={{
            flex: 0,
            minWidth: '100px',
            padding: '8px',
            borderColor: isSaved ? 'var(--accent-color)' : 'var(--border-color)',
            color: isSaved ? 'var(--accent-color)' : 'var(--text-primary)'
          }}
        >
          {isSaved ? 'Saved' : 'Save'}
        </button>
        <a href={job.applyUrl} target="_blank" rel="noopener noreferrer" className="btn btn-primary" style={{ flex: 0, padding: '8px 16px' }}>Apply</a>
      </div>
    </div>
  );
};

const FilterBar = ({ filters, setFilters, showMatchesOnly, setShowMatchesOnly }) => {
  const handleChange = (e) => {
    setFilters({ ...filters, [e.target.name]: e.target.value });
  };

  return (
    <div className="card" style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: '12px', alignItems: 'center' }}>
        <input
          name="search"
          placeholder="Search roles or companies..."
          value={filters.search}
          onChange={handleChange}
          className="input-field"
          style={{ padding: '10px', gridColumn: 'span 2' }}
        />
        <select name="location" value={filters.location} onChange={handleChange} className="input-field" style={{ padding: '10px' }}>
          <option value="">All Locations</option>
          <option value="Bangalore">Bangalore</option>
          <option value="Pune">Pune</option>
          <option value="Hyderabad">Hyderabad</option>
          <option value="Gurgaon">Gurgaon</option>
          <option value="Noida">Noida</option>
          <option value="Chennai">Chennai</option>
          <option value="Mumbai">Mumbai</option>
          <option value="Remote">Remote</option>
        </select>
        <select name="mode" value={filters.mode} onChange={handleChange} className="input-field" style={{ padding: '10px' }}>
          <option value="">All Modes</option>
          <option value="Onsite">Onsite</option>
          <option value="Hybrid">Hybrid</option>
          <option value="Remote">Remote</option>
        </select>
        <select name="experience" value={filters.experience} onChange={handleChange} className="input-field" style={{ padding: '10px' }}>
          <option value="">All Experience</option>
          <option value="Fresher">Fresher</option>
          <option value="0-1 Years">0-1 Years</option>
          <option value="1-3 Years">1-3 Years</option>
          <option value="3-5 Years">3-5 Years</option>
        </select>
        <select name="sort" value={filters.sort} onChange={handleChange} className="input-field" style={{ padding: '10px' }}>
          <option value="latest">Latest</option>
          <option value="matchScore">Match Score</option>
          <option value="salary">Salary (High-Low)</option>
        </select>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <select name="status" value={filters.status} onChange={handleChange} className="input-field" style={{ padding: '8px', minWidth: '150px' }}>
            <option value="">All Statuses</option>
            <option value="Not Applied">Not Applied</option>
            <option value="Applied">Applied</option>
            <option value="Rejected">Rejected</option>
            <option value="Selected">Selected</option>
          </select>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <input
            type="checkbox"
            id="matchToggle"
            checked={showMatchesOnly}
            onChange={(e) => setShowMatchesOnly(e.target.checked)}
            style={{ width: '16px', height: '16px' }}
          />
          <label htmlFor="matchToggle" style={{ fontSize: '14px', fontWeight: '500', color: 'var(--text-primary)', cursor: 'pointer' }}>
            Show only jobs above my threshold
          </label>
        </div>
      </div>
    </div>
  );
};

const Toast = ({ message, onClose }) => (
  <div style={{
    position: 'fixed',
    bottom: '32px',
    right: '32px',
    backgroundColor: '#111',
    color: '#fff',
    padding: '12px 24px',
    borderRadius: '8px',
    boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
    zIndex: 2000,
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    animation: 'slideIn 0.3s ease-out'
  }}>
    <span>{message}</span>
    <button onClick={onClose} style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer', fontSize: '18px' }}>&times;</button>
  </div>
);


/* --- Layout & Pages --- */

const Layout = ({ children }) => {
  const location = useLocation();
  const navItems = [
    { label: 'Dashboard', path: '/dashboard' },
    { label: 'Saved', path: '/saved' },
    { label: 'Digest', path: '/digest' },
    { label: 'Settings', path: '/settings' },
    { label: 'Proof', path: '/proof' }
  ];

  return (
    <div className="layout-container">
      <header className="top-bar">
        <Link to="/" className="top-bar__brand">
          JOB <span style={{ color: 'var(--accent-color)' }}>TRACKER</span>
        </Link>
        <nav className="top-bar__nav">
          {navItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`nav-link ${location.pathname === item.path ? 'active' : ''}`}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </header>
      <main className="main-content">
        {children}
      </main>
      <footer className="proof-footer">
        <div className="proof-item">
          <input type="checkbox" id="ui-built" defaultChecked />
          <label htmlFor="ui-built" className="proof-label">UI Built</label>
        </div>
        <div className="proof-item">
          <input type="checkbox" id="logic-working" defaultChecked />
          <label htmlFor="logic-working" className="proof-label">Logic Working</label>
        </div>
        <span style={{ fontSize: '12px', color: 'var(--text-secondary)', marginLeft: 'auto' }}>KodNest Premium Build</span>
      </footer>
    </div>
  );
};

const Landing = () => (
  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '80vh', textAlign: 'center' }}>
    <h1 style={{ fontSize: '64px', marginBottom: 'var(--space-2)' }}>Stop Missing The Right Jobs.</h1>
    <p style={{ fontSize: '20px', color: 'var(--text-secondary)', marginBottom: 'var(--space-4)' }}>
      Precision-matched job discovery delivered daily at 9AM.
    </p>
    <Link to="/dashboard" className="btn btn-primary" style={{ padding: '16px 32px', fontSize: '18px' }}>
      Start Tracking
    </Link>
  </div>
);

const Dashboard = ({ jobs, savedJobs, onToggleSave, onView, preferences, jobStatuses, onStatusChange }) => {
  const [filters, setFilters] = useState({ search: '', location: '', mode: '', experience: '', sort: 'latest', status: '' });
  const [showMatchesOnly, setShowMatchesOnly] = useState(false);

  // Filter Logic with Memoization for Performance
  const displayedJobs = useMemo(() => {
    let result = jobs.map(job => ({ ...job, score: calculateMatchScore(job, preferences) }));

    // Apply basic filters
    result = result.filter(job => {
      const matchesSearch = job.title.toLowerCase().includes(filters.search.toLowerCase()) || job.company.toLowerCase().includes(filters.search.toLowerCase());
      const matchesLocation = filters.location ? job.location === filters.location : true;
      const matchesMode = filters.mode ? job.mode === filters.mode : true;
      const matchesExperience = filters.experience ? job.experience === filters.experience : true;

      // Handle new status object structure
      const currentStatusObj = jobStatuses[job.id];
      const currentStatus = currentStatusObj?.status || 'Not Applied';
      const matchesStatus = filters.status ? currentStatus === filters.status : true;

      return matchesSearch && matchesLocation && matchesMode && matchesExperience && matchesStatus;
    });

    // Apply Match Threshold
    if (showMatchesOnly) {
      const threshold = parseInt(preferences?.minMatchScore || 40, 10);
      result = result.filter(job => job.score >= threshold);
    }

    // Apply Sorting
    result.sort((a, b) => {
      if (filters.sort === 'matchScore') return b.score - a.score;
      if (filters.sort === 'salary') return parseSalary(b.salaryRange) - parseSalary(a.salaryRange);
      // Default latest
      return a.postedDaysAgo - b.postedDaysAgo;
    });

    return result;
  }, [jobs, filters, preferences, showMatchesOnly, jobStatuses]);

  return (
    <div className="primary-workspace">
      <div className="context-header" style={{ paddingLeft: 0, background: 'transparent', border: 'none' }}>
        <h1>Dashboard</h1>
        <p className="context-header__subtext">Targeted opportunities for you.</p>
      </div>

      {!preferences && (
        <div className="card" style={{ backgroundColor: '#FFF3E0', borderColor: '#FFE0B2', marginBottom: '24px' }}>
          <h3 style={{ color: '#E65100', fontSize: '16px' }}>⚙️ Intelligent Matching Inactive</h3>
          <p style={{ fontSize: '14px', marginBottom: '12px' }}>Set your preferences in Settings to activate scoring and threshold filtering.</p>
          <Link to="/settings" className="btn btn-secondary" style={{ backgroundColor: '#fff' }}>Go to Settings</Link>
        </div>
      )}

      <FilterBar
        filters={filters}
        setFilters={setFilters}
        showMatchesOnly={showMatchesOnly}
        setShowMatchesOnly={setShowMatchesOnly}
      />

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))', gap: '24px', marginTop: '24px' }}>
        {displayedJobs.length > 0 ? (
          displayedJobs.map(job => (
            <JobCard
              key={job.id}
              job={job}
              isSaved={savedJobs.includes(job.id)}
              onToggleSave={onToggleSave}
              onView={onView}
              matchScore={job.score}
              status={jobStatuses[job.id]?.status}
              onStatusChange={onStatusChange}
            />
          ))
        ) : (
          <div className="card" style={{ gridColumn: '1 / -1', padding: 'var(--space-5)', textAlign: 'center' }}>
            <div style={{ fontSize: '48px', marginBottom: '16px', opacity: 0.3 }}>🔍</div>
            <h3 style={{ marginBottom: '8px' }}>No matches found</h3>
            <p style={{ color: 'var(--text-secondary)' }}>Try adjusting your filters or lowering your match threshold.</p>
            {showMatchesOnly && <button onClick={() => setShowMatchesOnly(false)} className="btn btn-secondary" style={{ marginTop: '16px' }}>Clear Threshold Filter</button>}
          </div>
        )}
      </div>
    </div>
  );
};

const Saved = ({ jobs, savedJobs, onToggleSave, onView, preferences, jobStatuses, onStatusChange }) => {
  // Saved View always shows match scores if preferences exist
  const savedJobList = jobs
    .filter(job => savedJobs.includes(job.id))
    .map(job => ({ ...job, score: calculateMatchScore(job, preferences) })); // Calc score for saved too

  return (
    <div className="primary-workspace">
      <div className="context-header" style={{ paddingLeft: 0, background: 'transparent', border: 'none' }}>
        <h1>Saved Jobs</h1>
        <p className="context-header__subtext">Your shortlisted opportunities.</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))', gap: '24px' }}>
        {savedJobList.length > 0 ? (
          savedJobList.map(job => (
            <JobCard
              key={job.id}
              job={job}
              isSaved={true}
              onToggleSave={onToggleSave}
              onView={onView}
              matchScore={job.score}
              status={jobStatuses[job.id]?.status}
              onStatusChange={onStatusChange}
            />
          ))
        ) : (
          <div className="card" style={{ gridColumn: '1 / -1', padding: 'var(--space-5)', textAlign: 'center' }}>
            <div style={{ fontSize: '48px', marginBottom: '16px', opacity: 0.3 }}>🔖</div>
            <h3 style={{ marginBottom: '8px' }}>No saved jobs yet</h3>
            <p style={{ color: 'var(--text-secondary)' }}>Bookmark jobs from the dashboard to track them here.</p>
            <Link to="/dashboard" className="btn btn-secondary" style={{ marginTop: '16px', display: 'inline-flex' }}>Browse Jobs</Link>
          </div>
        )}
      </div>
    </div>
  );
};

const Settings = ({ preferences, savePreferences }) => {
  const [formData, setFormData] = useState({
    roleKeywords: '',
    preferredLocations: [],
    preferredMode: [],
    experienceLevel: '',
    skills: '',
    minMatchScore: 40
  });

  useEffect(() => {
    if (preferences) {
      setFormData(preferences);
    }
  }, [preferences]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    if (type === 'checkbox') {
      // Handle Mode array
      if (name === 'preferredMode') {
        const val = e.target.value;
        setFormData(prev => {
          const modes = prev.preferredMode || [];
          return {
            ...prev,
            preferredMode: checked ? [...modes, val] : modes.filter(m => m !== val)
          };
        });
      }
    } else if (e.target.multiple) {
      // Handle multi-select locations
      const options = Array.from(e.target.selectedOptions, option => option.value);
      setFormData(prev => ({ ...prev, [name]: options }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }
  };

  const handleSubmit = () => {
    savePreferences(formData);
    alert('Preferences saved successfully!');
  };

  return (
    <div className="primary-workspace">
      <div className="context-header" style={{ paddingLeft: 0, background: 'transparent', border: 'none' }}>
        <h1>Preferences</h1>
        <p className="context-header__subtext">Configure your targeting criteria.</p>
      </div>

      <div className="card" style={{ maxWidth: '800px' }}>
        <div className="input-group">
          <label className="input-label">Role Keywords (comma separated)</label>
          <input
            type="text"
            name="roleKeywords"
            value={formData.roleKeywords}
            onChange={handleChange}
            className="input-field"
            placeholder="e.g. Frontend, React, Product Designer"
          />
        </div>

        <div className="input-group">
          <label className="input-label">Preferred Locations (hold Ctrl to select multiple)</label>
          <select
            multiple
            name="preferredLocations"
            value={formData.preferredLocations}
            onChange={handleChange}
            className="input-field"
            style={{ height: '140px' }}
          >
            {['Bangalore', 'Hyderabad', 'Pune', 'Gurgaon', 'Noida', 'Chennai', 'Mumbai', 'Remote'].map(loc => (
              <option key={loc} value={loc}>{loc}</option>
            ))}
          </select>
        </div>

        <div className="input-group">
          <label className="input-label">Work Mode</label>
          <div style={{ display: 'flex', gap: '16px', marginTop: '8px' }}>
            {['Remote', 'Hybrid', 'Onsite'].map(mode => (
              <label key={mode} style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '14px' }}>
                <input
                  type="checkbox"
                  name="preferredMode"
                  value={mode}
                  checked={formData.preferredMode?.includes(mode)}
                  onChange={handleChange}
                />
                {mode}
              </label>
            ))}
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-3)' }}>
          <div className="input-group">
            <label className="input-label">Experience Level</label>
            <select name="experienceLevel" value={formData.experienceLevel} onChange={handleChange} className="input-field">
              <option value="">Select Level</option>
              <option value="Fresher">Fresher</option>
              <option value="0-1 Years">0-1 Years</option>
              <option value="1-3 Years">1-3 Years</option>
              <option value="3-5 Years">3-5 Years</option>
            </select>
          </div>
          <div className="input-group">
            <label className="input-label">Minimum Match Score ({formData.minMatchScore}%)</label>
            <input
              type="range"
              name="minMatchScore"
              min="0"
              max="100"
              value={formData.minMatchScore}
              onChange={handleChange}
              style={{ width: '100%', marginTop: '12px' }}
            />
          </div>
        </div>

        <div className="input-group">
          <label className="input-label">My Skills (comma separated)</label>
          <input
            type="text"
            name="skills"
            value={formData.skills}
            onChange={handleChange}
            className="input-field"
            placeholder="e.g. Java, Python, React, SQL"
          />
        </div>

        <div style={{ marginTop: 'var(--space-3)', display: 'flex', justifyContent: 'flex-end' }}>
          <button onClick={handleSubmit} className="btn btn-primary">Save Preferences</button>
        </div>
      </div>
    </div>
  );
};

const Digest = ({ preferences, recentUpdates }) => {
  const [digest, setDigest] = useState(null);
  const [loading, setLoading] = useState(false);

  const getTodayDate = () => {
    const d = new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  useEffect(() => {
    const today = getTodayDate();
    const storedDigest = localStorage.getItem(`jobTrackerDigest_${today}`);
    if (storedDigest) {
      setDigest(JSON.parse(storedDigest));
    }
  }, []);

  const handleGenerate = () => {
    if (!preferences) return;
    setLoading(true);

    // Simulate "processing"
    setTimeout(() => {
      const today = getTodayDate();

      // 1. Score all jobs
      const scoredJobs = jobsData.map(job => ({
        ...job,
        score: calculateMatchScore(job, preferences)
      }));

      // 2. Sort: Match Score (desc) -> Posted Days (asc)
      scoredJobs.sort((a, b) => {
        if (b.score !== a.score) return b.score - a.score;
        return a.postedDaysAgo - b.postedDaysAgo;
      });

      // 3. Take top 10
      const top10 = scoredJobs.slice(0, 10);

      // 4. Store
      const digestData = {
        date: today,
        jobs: top10,
        generatedAt: new Date().toISOString()
      };

      localStorage.setItem(`jobTrackerDigest_${today}`, JSON.stringify(digestData));
      setDigest(digestData);
      setLoading(false);
    }, 800);
  };

  const handleCopy = () => {
    if (!digest) return;
    const text = digest.jobs.map((job, i) =>
      `${i + 1}. ${job.title} at ${job.company} (${job.location}) - Score: ${job.score}% - ${job.applyUrl}`
    ).join('\n');

    navigator.clipboard.writeText(`Here is your 9AM Job Digest for ${digest.date}:\n\n${text}`);
    alert('Digest copied to clipboard!');
  };

  const handleEmail = () => {
    if (!digest) return;
    const subject = encodeURIComponent(`My 9AM Job Digest - ${digest.date}`);
    const body = encodeURIComponent(
      `Here are the top matches for today:\n\n` +
      digest.jobs.map((job, i) =>
        `${i + 1}. ${job.title}\nCompany: ${job.company}\nLocation: ${job.location}\nMatch: ${job.score}%\nLink: ${job.applyUrl}\n`
      ).join('\n')
    );
    window.location.href = `mailto:?subject=${subject}&body=${body}`;
  };

  if (!preferences) {
    return (
      <div className="primary-workspace">
        <div className="context-header" style={{ paddingLeft: 0, background: 'transparent', border: 'none' }}>
          <h1>Daily Digest</h1>
          <p className="context-header__subtext">Targeted 9AM notifications.</p>
        </div>
        <div className="card" style={{ padding: 'var(--space-5)', textAlign: 'center', backgroundColor: '#FFF3E0', borderColor: '#FFE0B2' }}>
          <h3 style={{ color: '#E65100', marginBottom: '16px' }}>Preferences Required</h3>
          <p style={{ color: 'var(--text-primary)', marginBottom: '24px' }}>
            We cannot generate a personalized digest without knowing your targets.
          </p>
          <Link to="/settings" className="btn btn-secondary" style={{ backgroundColor: '#fff' }}>Configure Preferences</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="primary-workspace">
      <div className="context-header" style={{ paddingLeft: 0, background: 'transparent', border: 'none' }}>
        <h1>Daily Digest</h1>
        <p className="context-header__subtext">Your curated morning briefing.</p>
      </div>

      {recentUpdates.length > 0 && (
        <div className="card" style={{ marginBottom: '24px', backgroundColor: '#F8F9FA' }}>
          <h3 style={{ fontSize: '16px', marginBottom: '12px' }}>🔔 Recent Status Updates</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {recentUpdates.slice(0, 3).map((update, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px', paddingBottom: '8px', borderBottom: '1px solid #EEE' }}>
                <span><strong>{update.title}</strong> at {update.company}</span>
                <div style={{ textAlign: 'right' }}>
                  <span style={{
                    color: getStatusColor(update.status).text,
                    fontWeight: '600',
                    marginRight: '8px'
                  }}>{update.status}</span>
                  <span style={{ fontSize: '11px', color: '#666' }}>
                    {new Date(update.date).toLocaleDateString()}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {!digest ? (
        <div className="card" style={{ padding: 'var(--space-5)', textAlign: 'center' }}>
          <div style={{ fontSize: '48px', marginBottom: '16px' }}>☕</div>
          <h3 style={{ marginBottom: '8px' }}>Ready for your morning brief?</h3>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '24px' }}>
            Generate a fresh digest based on your current preferences ({preferences.roleKeywords || 'General'}).
          </p>
          <button onClick={handleGenerate} className="btn btn-primary" disabled={loading}>
            {loading ? 'Analyzing Market...' : 'Generate Today\'s 9AM Digest (Simulated)'}
          </button>
          <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '16px', fontStyle: 'italic' }}>
            Demo Mode: Daily 9AM trigger simulated manually.
          </p>
        </div>
      ) : (
        <div style={{ maxWidth: '800px', margin: '0 auto' }}>
          <div className="card" style={{ padding: '40px', backgroundColor: '#FFFFFF', border: '1px solid var(--border-color)' }}>
            {/* Digest Header */}
            <div style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '24px', marginBottom: '24px', textAlign: 'center' }}>
              <h2 style={{ fontSize: '24px', fontFamily: 'var(--font-serif)', marginBottom: '8px' }}>Top 10 Jobs For You</h2>
              <p style={{ fontSize: '14px', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '1px' }}>
                9AM Digest • {digest.date}
              </p>
            </div>

            {/* Job List */}
            {digest.jobs.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                {digest.jobs.map((job, index) => {
                  const scoreColor = getScoreColor(job.score);
                  return (
                    <div key={job.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '24px', borderBottom: '1px solid #f0f0f0' }}>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                          <span style={{ fontSize: '14px', color: 'var(--text-secondary)', fontWeight: '600' }}>#{index + 1}</span>
                          <h4 style={{ margin: 0, fontSize: '16px' }}>{job.title}</h4>
                        </div>
                        <div style={{ fontSize: '14px', color: 'var(--text-secondary)', marginLeft: '24px' }}>
                          {job.company} • {job.location}
                        </div>
                        <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginLeft: '24px', marginTop: '4px' }}>
                          {job.experience} • {job.salaryRange}
                        </div>
                      </div>

                      <div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '8px' }}>
                        <div style={{
                          backgroundColor: scoreColor.bg,
                          color: scoreColor.text,
                          border: `1px solid ${scoreColor.border}`,
                          fontSize: '11px',
                          fontWeight: '700',
                          padding: '2px 8px',
                          borderRadius: '4px'
                        }}>
                          {job.score}% Match
                        </div>
                        <a href={job.applyUrl} target="_blank" rel="noopener noreferrer" className="btn btn-secondary" style={{ padding: '6px 12px', fontSize: '12px' }}>
                          Apply
                        </a>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div style={{ textAlign: 'center', padding: '20px' }}>
                <p>No matching roles found today based on your strict criteria.</p>
              </div>
            )}

            {/* Digest Footer */}
            <div style={{ marginTop: '32px', textAlign: 'center' }}>
              <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '24px' }}>
                This digest was generated based on your preferences.
              </p>

              <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
                <button onClick={handleCopy} className="btn btn-secondary">Copy to Clipboard</button>
                <button onClick={handleEmail} className="btn btn-secondary">Create Email Draft</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const TestChecklist = () => {
  const [checks, setChecks] = useState(() => {
    const saved = localStorage.getItem('jobTrackerTestChecklist');
    return saved ? JSON.parse(saved) : {};
  });

  const testItems = [
    { id: 'prefs_persist', label: 'Preferences persist after refresh', hint: 'Change settings, refresh page, verify settings remain.' },
    { id: 'match_score', label: 'Match score calculates correctly', hint: 'Verify score logic adds up (e.g. +25 for title match).' },
    { id: 'matches_toggle', label: '"Show only matches" toggle works', hint: 'Enable toggle, ensure low score jobs disappear.' },
    { id: 'save_persist', label: 'Save job persists after refresh', hint: 'Save a job, refresh, check Saved tab.' },
    { id: 'apply_new_tab', label: 'Apply opens in new tab', hint: 'Click Apply, ensure target="_blank".' },
    { id: 'status_persist', label: 'Status update persists after refresh', hint: 'Change status to Applied, refresh, verify.' },
    { id: 'status_filter', label: 'Status filter works correctly', hint: 'Filter by Applied, ensure only applied jobs show.' },
    { id: 'digest_score', label: 'Digest generates top 10 by score', hint: 'Generate digest, verify order is Score desc.' },
    { id: 'digest_persist', label: 'Digest persists for the day', hint: 'Generate, refresh, ensure same digest loads.' },
    { id: 'no_console', label: 'No console errors on main pages', hint: 'Open DevTools, navigate around, check console.' },
  ];

  useEffect(() => {
    localStorage.setItem('jobTrackerTestChecklist', JSON.stringify(checks));
  }, [checks]);

  const toggleCheck = (id) => {
    setChecks(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const handleReset = () => {
    if (confirm('Reset all test progress?')) {
      setChecks({});
    }
  };

  const passedCount = Object.values(checks).filter(Boolean).length;
  const isComplete = passedCount === testItems.length;

  return (
    <div className="primary-workspace">
      <div className="context-header" style={{ paddingLeft: 0, background: 'transparent', border: 'none' }}>
        <h1>Test Checklist</h1>
        <p className="context-header__subtext">Quality assurance gateway.</p>
      </div>

      <div className="card" style={{ maxWidth: '800px' }}>
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '24px',
          paddingBottom: '16px',
          borderBottom: '1px solid var(--border-color)'
        }}>
          <div>
            <h2 style={{ fontSize: '20px', margin: 0, color: isComplete ? '#2E7D32' : 'var(--text-primary)' }}>
              Tests Passed: {passedCount} / {testItems.length}
            </h2>
            {!isComplete && (
              <p style={{ margin: '4px 0 0', color: '#E65100', fontSize: '14px' }}>
                ⚠️ Resolve all issues before shipping.
              </p>
            )}
            {isComplete && (
              <p style={{ margin: '4px 0 0', color: '#2E7D32', fontSize: '14px' }}>
                ✅ All systems operational. Ready to ship.
              </p>
            )}
          </div>
          <button onClick={handleReset} className="btn btn-secondary" style={{ fontSize: '12px' }}>Reset Status</button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {testItems.map(item => (
            <div key={item.id} style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
              <input
                type="checkbox"
                id={item.id}
                checked={!!checks[item.id]}
                onChange={() => toggleCheck(item.id)}
                style={{ marginTop: '4px', width: '18px', height: '18px', cursor: 'pointer' }}
              />
              <div>
                <label htmlFor={item.id} style={{ fontSize: '16px', fontWeight: '500', cursor: 'pointer' }}>
                  {item.label}
                </label>
                <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: '2px 0 0' }}>
                  {item.hint}
                </p>
              </div>
            </div>
          ))}
        </div>

        <div style={{ marginTop: '32px', display: 'flex', justifyContent: 'flex-end' }}>
          {isComplete ? (
            <Link to="/jt/08-ship" className="btn btn-primary">
              Proceed to Ship 🚀
            </Link>
          ) : (
            <button className="btn btn-secondary" disabled style={{ opacity: 0.5, cursor: 'not-allowed' }}>
              Ship Locked 🔒
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

const Ship = () => {
  const [isLocked, setIsLocked] = useState(true);

  useEffect(() => {
    const saved = localStorage.getItem('jobTrackerTestChecklist');
    const checks = saved ? JSON.parse(saved) : {};
    // Hardcoded count of 10 items
    const passedCount = Object.values(checks).filter(Boolean).length;
    setIsLocked(passedCount < 10);
  }, []);

  if (isLocked) {
    return (
      <div className="primary-workspace">
        <div style={{
          height: '60vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center'
        }}>
          <div style={{ fontSize: '64px', marginBottom: '24px' }}>🔒</div>
          <h1 style={{ marginBottom: '16px' }}>Shipping Locked</h1>
          <p style={{ color: 'var(--text-secondary)', maxWidth: '400px', marginBottom: '32px' }}>
            You must verify all test cases in the checklist before you can access the shipping controls.
          </p>
          <Link to="/jt/07-test" className="btn btn-primary">
            Go to Test Checklist
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="primary-workspace">
      <div className="context-header" style={{ paddingLeft: 0, background: 'transparent', border: 'none' }}>
        <h1>Ship Application</h1>
        <p className="context-header__subtext">Final release controls.</p>
      </div>

      <div className="card" style={{ textAlign: 'center', padding: '60px' }}>
        <div style={{ fontSize: '64px', marginBottom: '24px' }}>🚀</div>
        <h2 style={{ marginBottom: '16px' }}>Ready for Liftoff</h2>
        <p style={{ color: 'var(--text-secondary)', marginBottom: '32px' }}>
          All tests passed. System is stable.
        </p>
        <button className="btn btn-primary" onClick={() => alert('Application Shipped Successfully! (Simulation)')} style={{ padding: '16px 32px', fontSize: '18px' }}>
          DEPLOY TO PRODUCTION
        </button>
      </div>
    </div>
  );
};

const Proof = () => {
  const [artifacts, setArtifacts] = useState(() => {
    const saved = localStorage.getItem('jobTrackerProofArtifacts');
    return saved ? JSON.parse(saved) : {
      lovableLink: '',
      githubLink: '',
      deploymentLink: ''
    };
  });

  const [errors, setErrors] = useState({});

  useEffect(() => {
    localStorage.setItem('jobTrackerProofArtifacts', JSON.stringify(artifacts));
  }, [artifacts]);

  const steps = [
    { id: 1, name: 'Project Setup', status: 'Completed' },
    { id: 2, name: 'Core UI Implementation', status: 'Completed' },
    { id: 3, name: 'Match Scoring Engine', status: 'Completed' },
    { id: 4, name: 'Daily Digest System', status: 'Completed' },
    { id: 5, name: 'Status Tracking', status: 'Completed' },
    { id: 6, name: 'Test Checklist', status: 'Completed' },
    { id: 7, name: 'Proof Collection', status: 'Completed' },
    { id: 8, name: 'Final Deployment', status: artifacts.lovableLink && artifacts.githubLink && artifacts.deploymentLink ? 'Completed' : 'Pending' }
  ];

  const validateURL = (url) => {
    if (!url) return false;
    try {
      new URL(url);
      return url.startsWith('http://') || url.startsWith('https://');
    } catch {
      return false;
    }
  };

  const handleChange = (field, value) => {
    setArtifacts(prev => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  const handleValidate = () => {
    const newErrors = {};

    if (!validateURL(artifacts.lovableLink)) {
      newErrors.lovableLink = 'Please enter a valid URL starting with http:// or https://';
    }
    if (!validateURL(artifacts.githubLink)) {
      newErrors.githubLink = 'Please enter a valid URL starting with http:// or https://';
    }
    if (!validateURL(artifacts.deploymentLink)) {
      newErrors.deploymentLink = 'Please enter a valid URL starting with http:// or https://';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleCopySubmission = () => {
    if (!handleValidate()) {
      alert('Please fix the URL errors before copying submission.');
      return;
    }

    const submissionText = `------------------------------------------
Job Notification Tracker — Final Submission

Lovable Project:
${artifacts.lovableLink}

GitHub Repository:
${artifacts.githubLink}

Live Deployment:
${artifacts.deploymentLink}

Core Features:
- Intelligent match scoring
- Daily digest simulation
- Status tracking
- Test checklist enforced
------------------------------------------`;

    navigator.clipboard.writeText(submissionText);
    alert('Final submission copied to clipboard!');
  };

  // Check if all conditions for "Shipped" are met
  const checkTestsPassed = () => {
    const saved = localStorage.getItem('jobTrackerTestChecklist');
    const checks = saved ? JSON.parse(saved) : {};
    const passedCount = Object.values(checks).filter(Boolean).length;
    return passedCount === 10;
  };

  const allLinksProvided = artifacts.lovableLink && artifacts.githubLink && artifacts.deploymentLink;
  const allLinksValid = validateURL(artifacts.lovableLink) && validateURL(artifacts.githubLink) && validateURL(artifacts.deploymentLink);
  const testsPassed = checkTestsPassed();

  const isShipped = allLinksProvided && allLinksValid && testsPassed;

  const getStatusBadge = () => {
    if (isShipped) {
      return { label: 'Shipped', color: '#2E7D32', bg: '#E8F5E9', border: '#C8E6C9' };
    } else if (allLinksProvided || testsPassed) {
      return { label: 'In Progress', color: '#F57F17', bg: '#FFF8E1', border: '#FFECB3' };
    } else {
      return { label: 'Not Started', color: '#616161', bg: '#F5F5F5', border: '#E0E0E0' };
    }
  };

  const statusBadge = getStatusBadge();

  return (
    <div className="primary-workspace">
      <div className="context-header" style={{ paddingLeft: 0, background: 'transparent', border: 'none' }}>
        <h1>Project Proof & Submission</h1>
        <p className="context-header__subtext">Final validation and deployment artifacts.</p>
      </div>

      {/* Project Header */}
      <div className="card" style={{ marginBottom: '24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h2 style={{ fontSize: '20px', margin: 0 }}>Project 1 — Job Notification Tracker</h2>
            <p style={{ fontSize: '14px', color: 'var(--text-secondary)', margin: '4px 0 0' }}>
              Precision-matched job discovery with intelligent scoring
            </p>
          </div>
          <div style={{
            padding: '6px 16px',
            borderRadius: '100px',
            backgroundColor: statusBadge.bg,
            color: statusBadge.color,
            border: `1px solid ${statusBadge.border}`,
            fontSize: '14px',
            fontWeight: '600'
          }}>
            {statusBadge.label}
          </div>
        </div>
      </div>

      {/* Shipped Success Message */}
      {isShipped && (
        <div className="card" style={{
          marginBottom: '24px',
          backgroundColor: '#E8F5E9',
          borderColor: '#C8E6C9',
          textAlign: 'center',
          padding: 'var(--space-4)'
        }}>
          <div style={{ fontSize: '32px', marginBottom: '8px' }}>✓</div>
          <h3 style={{ color: '#2E7D32', fontSize: '18px', margin: 0 }}>
            Project 1 Shipped Successfully.
          </h3>
          <p style={{ fontSize: '14px', color: '#2E7D32', margin: '4px 0 0', opacity: 0.8 }}>
            All requirements met. System validated.
          </p>
        </div>
      )}

      {/* Step Completion Summary */}
      <div className="card" style={{ marginBottom: '24px' }}>
        <h3 style={{ fontSize: '16px', marginBottom: '16px', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>
          Step Completion Summary
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '12px' }}>
          {steps.map(step => (
            <div key={step.id} style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '12px',
              backgroundColor: step.status === 'Completed' ? '#F8F9FA' : '#FFF',
              borderRadius: '8px',
              border: '1px solid var(--border-color)'
            }}>
              <span style={{ fontSize: '14px', fontWeight: '500' }}>
                {step.id}. {step.name}
              </span>
              <span style={{
                fontSize: '12px',
                fontWeight: '600',
                color: step.status === 'Completed' ? '#2E7D32' : '#9E9E9E'
              }}>
                {step.status === 'Completed' ? '✓' : '○'} {step.status}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Artifact Collection */}
      <div className="card" style={{ marginBottom: '24px' }}>
        <h3 style={{ fontSize: '16px', marginBottom: '16px', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>
          Artifact Collection
        </h3>

        <div className="input-group">
          <label className="input-label">Lovable Project Link *</label>
          <input
            type="text"
            className="input-field"
            placeholder="https://lovable.dev/projects/..."
            value={artifacts.lovableLink}
            onChange={(e) => handleChange('lovableLink', e.target.value)}
            style={{ borderColor: errors.lovableLink ? '#C62828' : 'var(--border-color)' }}
          />
          {errors.lovableLink && (
            <p style={{ fontSize: '12px', color: '#C62828', margin: '4px 0 0' }}>{errors.lovableLink}</p>
          )}
        </div>

        <div className="input-group">
          <label className="input-label">GitHub Repository Link *</label>
          <input
            type="text"
            className="input-field"
            placeholder="https://github.com/username/repo"
            value={artifacts.githubLink}
            onChange={(e) => handleChange('githubLink', e.target.value)}
            style={{ borderColor: errors.githubLink ? '#C62828' : 'var(--border-color)' }}
          />
          {errors.githubLink && (
            <p style={{ fontSize: '12px', color: '#C62828', margin: '4px 0 0' }}>{errors.githubLink}</p>
          )}
        </div>

        <div className="input-group">
          <label className="input-label">Deployed URL (Vercel or equivalent) *</label>
          <input
            type="text"
            className="input-field"
            placeholder="https://your-app.vercel.app"
            value={artifacts.deploymentLink}
            onChange={(e) => handleChange('deploymentLink', e.target.value)}
            style={{ borderColor: errors.deploymentLink ? '#C62828' : 'var(--border-color)' }}
          />
          {errors.deploymentLink && (
            <p style={{ fontSize: '12px', color: '#C62828', margin: '4px 0 0' }}>{errors.deploymentLink}</p>
          )}
        </div>

        {!testsPassed && (
          <div style={{
            marginTop: '16px',
            padding: '12px',
            backgroundColor: '#FFF3E0',
            borderRadius: '8px',
            border: '1px solid #FFE0B2'
          }}>
            <p style={{ fontSize: '14px', color: '#E65100', margin: 0 }}>
              ⚠️ Complete all test checklist items at <Link to="/jt/07-test" style={{ color: '#E65100', textDecoration: 'underline' }}>/jt/07-test</Link> before shipping.
            </p>
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="card">
        <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
          <button
            onClick={handleCopySubmission}
            className="btn btn-primary"
            disabled={!isShipped}
            style={{ opacity: isShipped ? 1 : 0.5, cursor: isShipped ? 'pointer' : 'not-allowed' }}
          >
            Copy Final Submission
          </button>
        </div>
        {!isShipped && (
          <p style={{ fontSize: '12px', color: 'var(--text-secondary)', margin: '12px 0 0', textAlign: 'right' }}>
            Complete all requirements to enable submission export.
          </p>
        )}
      </div>
    </div>
  );
};

/* --- Main App Container --- */

const App = () => {
  const [jobs] = useState(jobsData);
  const [savedJobs, setSavedJobs] = useState(() => {
    const saved = localStorage.getItem('savedJobs');
    return saved ? JSON.parse(saved) : [];
  });
  // jobStatuses: { [jobId]: { status: 'Applied', date: ISOString } }
  const [jobStatuses, setJobStatuses] = useState(() => {
    const stored = localStorage.getItem('jobTrackerStatuses');
    if (!stored) return {};
    const parsed = JSON.parse(stored);
    // Migration check: if old format (string), wipe or convert. Let's wipe to be safe/simple.
    const sample = Object.values(parsed)[0];
    if (sample && typeof sample === 'string') return {};
    return parsed;
  });
  const [preferences, setPreferences] = useState(() => {
    const prefs = localStorage.getItem('jobTrackerPreferences');
    return prefs ? JSON.parse(prefs) : null;
  });
  const [selectedJob, setSelectedJob] = useState(null);
  const [notification, setNotification] = useState(null);

  // Derive recent updates log
  const recentUpdates = useMemo(() => {
    const updates = [];
    Object.entries(jobStatuses).forEach(([id, data]) => {
      const job = jobs.find(j => j.id === id);
      // Ensure data is object with status
      if (job && data && data.status && data.status !== 'Not Applied') {
        updates.push({
          title: job.title,
          company: job.company,
          status: data.status,
          date: data.date,
          id
        });
      }
    });
    // Sort by date (newest first)
    updates.sort((a, b) => new Date(b.date) - new Date(a.date));
    return updates;
  }, [jobStatuses, jobs]);


  useEffect(() => {
    localStorage.setItem('savedJobs', JSON.stringify(savedJobs));
  }, [savedJobs]);

  useEffect(() => {
    localStorage.setItem('jobTrackerStatuses', JSON.stringify(jobStatuses));
  }, [jobStatuses]);

  const toggleSave = (id) => {
    setSavedJobs(prev => prev.includes(id) ? prev.filter(jobId => jobId !== id) : [...prev, id]);
  };

  const handleStatusChange = (id, newStatus) => {
    setJobStatuses(prev => ({
      ...prev,
      [id]: { status: newStatus, date: new Date().toISOString() }
    }));
    setNotification(`Status updated: ${newStatus}`);
    setTimeout(() => setNotification(null), 3000);
  };

  const savePreferences = (newPrefs) => {
    setPreferences(newPrefs);
    localStorage.setItem('jobTrackerPreferences', JSON.stringify(newPrefs));
  };

  // Calculate score for modal view
  const getSelectedJobScore = () => {
    if (!selectedJob || !preferences) return 0;
    return calculateMatchScore(selectedJob, preferences);
  }

  return (
    <BrowserRouter>
      <Layout>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route
            path="/dashboard"
            element={<Dashboard
              jobs={jobs}
              savedJobs={savedJobs}
              onToggleSave={toggleSave}
              onView={setSelectedJob}
              preferences={preferences}
              jobStatuses={jobStatuses}
              onStatusChange={handleStatusChange}
            />}
          />
          <Route
            path="/saved"
            element={<Saved
              jobs={jobs}
              savedJobs={savedJobs}
              onToggleSave={toggleSave}
              onView={setSelectedJob}
              preferences={preferences}
              jobStatuses={jobStatuses}
              onStatusChange={handleStatusChange}
            />}
          />
          <Route
            path="/settings"
            element={<Settings preferences={preferences} savePreferences={savePreferences} />}
          />
          <Route path="/digest" element={<Digest preferences={preferences} recentUpdates={recentUpdates} />} />
          <Route path="/proof" element={<Proof />} />
          <Route path="/jt/07-test" element={<TestChecklist />} />
          <Route path="/jt/08-ship" element={<Ship />} />
        </Routes>
      </Layout>

      {selectedJob && <JobModal job={selectedJob} onClose={() => setSelectedJob(null)} matchScore={getSelectedJobScore()} />}
      {notification && <Toast message={notification} onClose={() => setNotification(null)} />}
    </BrowserRouter>
  );
};

export default App;
