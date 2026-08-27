import React, { useState, useEffect } from 'react';
import { GoogleFormBuilder } from '../components/GoogleFormBuilder';

const INITIAL_INSTITUTIONS = [
  {
    id: 'inst_greenpark',
    name: 'Green Park International School',
    code: 'GPS-01',
    category: 'School',
    location: 'Main Campus, Sector 4',
    status: 'Active',
    boardType: 'CBSE Board',
    grades: [
      { gradeNum: 3, gradeName: 'CLASS 3rd' },
      { gradeNum: 4, gradeName: 'CLASS 4th' },
      { gradeNum: 5, gradeName: 'CLASS 5th' },
      { gradeNum: 6, gradeName: 'CLASS 6th' },
      { gradeNum: 7, gradeName: 'CLASS 7th' },
      { gradeNum: 8, gradeName: 'CLASS 8th' },
      { gradeNum: 9, gradeName: 'CLASS 9th' },
      { gradeNum: 10, gradeName: 'CLASS 10th' }
    ],
    chapterApprovals: {
      3: { 1: true, 2: true, 3: true, 4: true, 5: true, 6: true },
      4: { 1: true, 2: true },
      5: { 1: true, 2: true },
      6: { 1: true, 2: true },
      7: { 1: true, 2: true },
      8: { 1: true, 2: true },
      9: { 1: true, 2: true },
      10: { 1: true, 2: true }
    }
  }
];

export const ChapterApprovalsPage = () => {
  const [institutions, setInstitutions] = useState([]);
  const [selectedInstId, setSelectedInstId] = useState('inst_greenpark');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [showAddModal, setShowAddModal] = useState(false);

  // Edit Institution Modal state
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingInstId, setEditingInstId] = useState(null);

  // Form Builder Modal state
  const [showFormBuilder, setShowFormBuilder] = useState(false);
  const [builderContext, setBuilderContext] = useState(null); // { instId, subId, chapter }

  // Form states
  const [formName, setFormName] = useState('');
  const [formCategory, setFormCategory] = useState('School');
  const [formCode, setFormCode] = useState('');
  const [formLocation, setFormLocation] = useState('');
  const [formSchoolChapters, setFormSchoolChapters] = useState('');
  const [formCollegeDepts, setFormCollegeDepts] = useState('');
  const [formCollegeChapters, setFormCollegeChapters] = useState('');

  useEffect(() => {
    const handleSync = () => {
      const saved = localStorage.getItem('engloray_institutions_db');
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setInstitutions(parsed);
            return;
          }
        } catch (e) {}
      }
      setInstitutions(INITIAL_INSTITUTIONS);
    };

    handleSync();

    window.addEventListener('storage', handleSync);
    const channel = window.BroadcastChannel ? new BroadcastChannel('engloray_institutions_live') : null;
    if (channel) {
      channel.onmessage = (e) => {
        if (e.data && e.data.type === 'INSTITUTIONS_UPDATE') handleSync();
      };
    }

    return () => {
      window.removeEventListener('storage', handleSync);
      if (channel) channel.close();
    };
  }, []);

  const saveInstitutions = (data) => {
    setInstitutions(data);
    try {
      localStorage.setItem('engloray_institutions_db', JSON.stringify(data));
    } catch (e) {}

    window.dispatchEvent(new Event('storage'));

    // Post to opener/parent windows for cross-port real-time synchronization (e.g. port 3001 <-> 3000)
    if (window.opener && !window.opener.closed) {
      try { window.opener.postMessage({ type: 'ENGLORAY_INSTITUTIONS_SYNC', data: data }, '*'); } catch (e) {}
    }
    if (window.parent && window.parent !== window) {
      try { window.parent.postMessage({ type: 'ENGLORAY_INSTITUTIONS_SYNC', data: data }, '*'); } catch (e) {}
    }

    if (window.BroadcastChannel) {
      try {
        const bc = new BroadcastChannel('engloray_institutions_live');
        bc.postMessage({ type: 'INSTITUTIONS_UPDATE', data: data, ts: Date.now() });
        bc.close();
      } catch (e) {}
    }
  };

  const handleToggleApproval = (instId, subId, chapId) => {
    const updated = institutions.map(inst => {
      if (inst.id === instId) {
        const currentApprovals = inst.chapterApprovals || {};
        const subApprovals = currentApprovals[subId] || {};
        const currentVal = subApprovals[chapId] !== false; // default true
        return {
          ...inst,
          chapterApprovals: {
            ...currentApprovals,
            [subId]: {
              ...subApprovals,
              [chapId]: !currentVal
            }
          }
        };
      }
      return inst;
    });
    saveInstitutions(updated);
  };

  const handleApproveAllSub = (instId, subId) => {
    const updated = institutions.map(inst => {
      if (inst.id === instId) {
        const currentApprovals = inst.chapterApprovals || {};
        const subApprovals = { ...(currentApprovals[subId] || {}) };
        // set chapters 1 to 6 as approved
        [1, 2, 3, 4, 5, 6].forEach(cNum => {
          subApprovals[cNum] = true;
        });
        return {
          ...inst,
          chapterApprovals: {
            ...currentApprovals,
            [subId]: subApprovals
          }
        };
      }
      return inst;
    });
    saveInstitutions(updated);
  };

  const handleCreateInstitution = (e) => {
    e.preventDefault();
    if (!formName.trim()) return;

    let newInst = null;
    if (formCategory === 'College') {
      const deptsRaw = formCollegeDepts.trim()
        ? formCollegeDepts.split(',').map(s => s.trim()).filter(Boolean)
        : ['Computer Science & Tech', 'AI & Data Science', 'Electronics & Communication'];
      const chapsRaw = formCollegeChapters.trim()
        ? formCollegeChapters.split(',').map(s => s.trim()).filter(Boolean)
        : ['Data Structures & Algorithms', 'Operating Systems & Cloud', 'Web Engineering', 'Machine Learning'];

      const collegeDepts = deptsRaw.map((deptName, idx) => ({
        deptId: idx + 1,
        deptName: deptName,
        chapters: chapsRaw.map((cTitle, cIdx) => ({
          chapterNumber: cIdx + 1,
          title: cTitle,
          description: `Advanced core syllabus module for ${deptName} department.`
        }))
      }));

      newInst = {
        id: `inst_${Date.now()}`,
        name: formName.trim(),
        code: formCode.trim() || `INST-${Date.now().toString().slice(-4)}`,
        category: 'College',
        location: formLocation.trim() || 'Main Campus',
        status: 'Active',
        boardType: 'Autonomous University / Higher Ed',
        departments: collegeDepts,
        chapterApprovals: {
          1: { 1: true, 2: true, 3: true, 4: true },
          2: { 1: true, 2: true, 3: true, 4: true }
        }
      };
    } else {
      const customChaps = formSchoolChapters.trim()
        ? formSchoolChapters.split(',').map(s => s.trim()).filter(Boolean)
        : null;

      newInst = {
        id: `inst_${Date.now()}`,
        name: formName.trim(),
        code: formCode.trim() || `GPS-${Date.now().toString().slice(-4)}`,
        category: 'School',
        location: formLocation.trim() || 'Main Campus',
        status: 'Active',
        boardType: 'State / CBSE Board',
        grades: [
          { gradeNum: 3, gradeName: 'CLASS 3rd' },
          { gradeNum: 4, gradeName: 'CLASS 4th' },
          { gradeNum: 5, gradeName: 'CLASS 5th' },
          { gradeNum: 6, gradeName: 'CLASS 6th' },
          { gradeNum: 7, gradeName: 'CLASS 7th' },
          { gradeNum: 8, gradeName: 'CLASS 8th' },
          { gradeNum: 9, gradeName: 'CLASS 9th' },
          { gradeNum: 10, gradeName: 'CLASS 10th' }
        ],
        customChapters: customChaps,
        chapterApprovals: {
          3: { 1: true, 2: true, 3: true },
          4: { 1: true, 2: true }
        }
      };
    }

    const updated = [...institutions, newInst];
    saveInstitutions(updated);
    setSelectedInstId(newInst.id);
    setShowAddModal(false);
    setFormName('');
    setFormCode('');
    setFormLocation('');
    setFormSchoolChapters('');
    setFormCollegeDepts('');
    setFormCollegeChapters('');
  };

  const handleRemoveInstitution = (instId) => {
    const target = institutions.find(i => i.id === instId);
    if (!target) return;

    if (window.confirm(`Are you sure you want to remove "${target.name}"? This action will unregister the campus.`)) {
      const updated = institutions.filter(i => i.id !== instId);
      saveInstitutions(updated);
      if (selectedInstId === instId) {
        setSelectedInstId(updated.length > 0 ? updated[0].id : null);
      }
    }
  };

  const handleOpenEditInstitution = (inst) => {
    setEditingInstId(inst.id);
    setFormName(inst.name || '');
    setFormCategory(inst.category || 'School');
    setFormCode(inst.code || '');
    setFormLocation(inst.location || '');
    setShowEditModal(true);
  };

  const handleSaveEditInstitution = (e) => {
    e.preventDefault();
    if (!editingInstId || !formName.trim()) return;

    const updated = institutions.map(inst => {
      if (inst.id === editingInstId) {
        return {
          ...inst,
          name: formName.trim(),
          category: formCategory,
          code: formCode.trim() || inst.code,
          location: formLocation.trim() || inst.location
        };
      }
      return inst;
    });

    saveInstitutions(updated);
    setShowEditModal(false);
    setEditingInstId(null);
    setFormName('');
    setFormCode('');
    setFormLocation('');
  };

  const handleOpenFormBuilder = (instId, subId, chapter) => {
    setBuilderContext({ instId, subId, chapter });
    setShowFormBuilder(true);
  };

  const handleSaveFormBuilderData = (formData) => {
    if (!builderContext) return;
    const { instId, subId, chapter } = builderContext;
    const key = `${subId}_${chapter.chapterNumber}`;

    const updated = institutions.map(inst => {
      if (inst.id === instId) {
        const currentForms = inst.chapterForms || {};
        return {
          ...inst,
          chapterForms: {
            ...currentForms,
            [key]: formData
          }
        };
      }
      return inst;
    });

    saveInstitutions(updated);
    setShowFormBuilder(false);
    setBuilderContext(null);
  };

  const filteredInsts = institutions.filter(inst => {
    if (categoryFilter === 'ALL') return true;
    return inst.category === categoryFilter;
  });

  const selectedInst = institutions.find(i => i.id === selectedInstId) || null;

  return (
    <div style={{ padding: '10px 0' }}>
      {/* Redesigned Premium Hero Header Banner */}
      <div style={{ background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #1e40af 100%)', borderRadius: '20px', padding: '22px 24px', color: '#ffffff', marginBottom: '24px', boxShadow: '0 10px 30px rgba(15,23,42,0.12)', position: 'relative', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', right: '-20px', top: '-20px', width: '140px', height: '140px', background: 'rgba(255,255,255,0.05)', borderRadius: '50%', pointerEvents: 'none' }}></div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px', position: 'relative', zIndex: 1 }}>
          <div style={{ flex: '1 1 280px' }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', background: 'rgba(255,255,255,0.12)', padding: '4px 12px', borderRadius: '20px', fontSize: '0.75rem', fontWeight: '700', color: '#93c5fd', marginBottom: '8px', backdropFilter: 'blur(4px)' }}>
              <i className="fa-solid fa-building-columns"></i> Institutional Campus Management
            </div>
            <h1 style={{ fontSize: '1.45rem', fontWeight: '800', color: '#ffffff', margin: '0 0 4px 0', letterSpacing: '-0.02em' }}>
              College / School
            </h1>
            <p style={{ fontSize: '0.85rem', color: 'rgba(255,255,255,0.85)', margin: 0, lineHeight: 1.4 }}>
              Manage campus-wise class &amp; department approvals and register new institutions.
            </p>
          </div>

          <button
            className="btn btn-primary"
            onClick={() => setShowAddModal(true)}
            style={{ background: '#ffffff', color: '#1e40af', fontWeight: '800', fontSize: '0.875rem', borderRadius: '14px', padding: '10px 20px', border: 'none', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '8px', boxShadow: '0 4px 14px rgba(0,0,0,0.15)' }}
          >
            <i className="fa-solid fa-plus-circle" style={{ color: '#2563eb' }}></i> Add New School / College
          </button>
        </div>

        {/* Segmented Category Control Bar inside Header */}
        <div style={{ marginTop: '20px', paddingTop: '16px', borderTop: '1px solid rgba(255,255,255,0.15)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
          <div style={{ display: 'inline-flex', background: 'rgba(15,23,42,0.4)', padding: '4px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.12)', gap: '4px' }}>
            <button
              onClick={() => setCategoryFilter('ALL')}
              style={{ padding: '6px 16px', borderRadius: '9px', border: 'none', fontSize: '0.8rem', fontWeight: '700', cursor: 'pointer', transition: 'all 0.2s ease', background: categoryFilter === 'ALL' ? '#ffffff' : 'transparent', color: categoryFilter === 'ALL' ? '#1e40af' : 'rgba(255,255,255,0.85)' }}
            >
              All Campuses ({institutions.length})
            </button>
            <button
              onClick={() => setCategoryFilter('School')}
              style={{ padding: '6px 16px', borderRadius: '9px', border: 'none', fontSize: '0.8rem', fontWeight: '700', cursor: 'pointer', transition: 'all 0.2s ease', background: categoryFilter === 'School' ? '#ffffff' : 'transparent', color: categoryFilter === 'School' ? '#1e40af' : 'rgba(255,255,255,0.85)' }}
            >
              🏫 Schools ({institutions.filter(i => i.category === 'School').length})
            </button>
            <button
              onClick={() => setCategoryFilter('College')}
              style={{ padding: '6px 16px', borderRadius: '9px', border: 'none', fontSize: '0.8rem', fontWeight: '700', cursor: 'pointer', transition: 'all 0.2s ease', background: categoryFilter === 'College' ? '#ffffff' : 'transparent', color: categoryFilter === 'College' ? '#1e40af' : 'rgba(255,255,255,0.85)' }}
            >
              🏛️ Colleges ({institutions.filter(i => i.category === 'College').length})
            </button>
          </div>

          <span style={{ fontSize: '0.775rem', color: 'rgba(255,255,255,0.8)', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <i className="fa-solid fa-circle-info" style={{ color: '#60a5fa' }}></i> Select a campus card below to inspect its modules
          </span>
        </div>
      </div>

      {/* Institution Cards Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '14px', marginBottom: '24px' }}>
        {filteredInsts.map(inst => {
          const isSelected = inst.id === selectedInstId;
          const subGroupCount = inst.category === 'College'
            ? ((inst.departments || []).length || 3) + ' Departments'
            : ((inst.grades || []).length || 8) + ' Classes';

          return (
            <div
              key={inst.id}
              onClick={() => setSelectedInstId(inst.id)}
              style={{ border: `2px solid ${isSelected ? '#2563eb' : '#e2e8f0'}`, borderRadius: '16px', padding: '18px 20px', background: isSelected ? '#eff6ff' : '#ffffff', cursor: 'pointer', transition: 'all 0.2s ease', boxShadow: isSelected ? '0 8px 24px rgba(37,99,235,0.15)' : '0 2px 6px rgba(0,0,0,0.02)' }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <span style={{ fontSize: '0.68rem', fontWeight: '800', padding: '3px 8px', borderRadius: '6px', textTransform: 'uppercase', background: inst.category === 'College' ? '#f3e8ff' : '#dbeafe', color: inst.category === 'College' ? '#7c3aed' : '#1e40af' }}>
                  {inst.category}
                </span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  {isSelected && (
                    <span style={{ fontSize: '0.7rem', fontWeight: '800', color: '#16a34a', background: '#dcfce7', padding: '2px 8px', borderRadius: '6px' }}>
                      <i className="fa-solid fa-circle-check"></i> Active
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleOpenEditInstitution(inst);
                    }}
                    style={{ background: 'transparent', border: 'none', color: '#2563eb', fontSize: '0.85rem', padding: '4px 6px', borderRadius: '6px', cursor: 'pointer' }}
                    title="Edit Campus Details"
                  >
                    <i className="fa-solid fa-pen"></i>
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleRemoveInstitution(inst.id);
                    }}
                    style={{ background: 'transparent', border: 'none', color: '#ef4444', fontSize: '0.85rem', padding: '4px 6px', borderRadius: '6px', cursor: 'pointer' }}
                    title="Remove Campus"
                  >
                    <i className="fa-solid fa-trash-can"></i>
                  </button>
                </div>
              </div>

              <h4 style={{ fontSize: '1.05rem', fontWeight: '800', color: '#0f172a', margin: '0 0 4px 0', lineHeight: 1.25 }}>
                {inst.name}
              </h4>
              <div style={{ fontSize: '0.775rem', color: '#64748b', marginBottom: '12px' }}>
                <i className="fa-solid fa-location-dot" style={{ color: '#2563eb' }}></i> {inst.location || 'Main Campus'}
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '10px', borderTop: `1px solid ${isSelected ? '#bfdbfe' : '#f1f5f9'}`, fontSize: '0.775rem', fontWeight: '700', color: '#475569' }}>
                <span>{subGroupCount}</span>
                <span style={{ color: '#2563eb' }}>{isSelected ? 'Viewing Chapters ↓' : 'Click to View Chapters →'}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Selected Institution Details */}
      {!selectedInst ? (
        <div style={{ border: '2px dashed #cbd5e1', borderRadius: '20px', padding: '48px 24px', textAlign: 'center', background: '#f8fafc' }}>
          <div style={{ width: '56px', height: '56px', borderRadius: '50%', background: '#eff6ff', color: '#2563eb', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.6rem', margin: '0 auto 12px auto' }}>
            <i className="fa-solid fa-hand-pointer"></i>
          </div>
          <h3 style={{ fontSize: '1.15rem', fontWeight: '800', color: '#0f172a', margin: '0 0 6px 0' }}>Select a School or College Above</h3>
          <p style={{ fontSize: '0.875rem', color: '#64748b', maxWidth: '460px', margin: '0 auto' }}>
            Click on any School or College card above to inspect its class/department-wise chapters and approve curriculum content for that specific campus.
          </p>
        </div>
      ) : (
        <div>
          {/* Selected Banner */}
          <div style={{ background: 'linear-gradient(135deg, #0f172a 0%, #1e3a8a 50%, #2563eb 100%)', color: '#ffffff', borderRadius: '20px', padding: '22px 24px', marginBottom: '24px', boxShadow: '0 10px 28px rgba(37,99,235,0.25)', position: 'relative', overflow: 'hidden' }}>
            <div style={{ position: 'absolute', right: '-20px', top: '-20px', width: '140px', height: '140px', background: 'rgba(255,255,255,0.05)', borderRadius: '50%', pointerEvents: 'none' }}></div>

            <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '10px' }}>
              <span style={{ background: '#ffffff', color: '#1e40af', fontWeight: '800', fontSize: '0.7rem', textTransform: 'uppercase', padding: '4px 12px', borderRadius: '20px', letterSpacing: '0.04em' }}>
                {selectedInst.category}
              </span>
              <span style={{ fontSize: '0.775rem', color: 'rgba(255,255,255,0.9)', fontWeight: '600', background: 'rgba(255,255,255,0.12)', padding: '3px 10px', borderRadius: '12px' }}>
                Code: {selectedInst.code || 'INST-01'}
              </span>
              <span style={{ fontSize: '0.775rem', color: 'rgba(255,255,255,0.9)', fontWeight: '600', background: 'rgba(255,255,255,0.12)', padding: '3px 10px', borderRadius: '12px' }}>
                {selectedInst.boardType || 'CBSE Board'}
              </span>
            </div>

            <h2 style={{ fontSize: '1.35rem', fontWeight: '800', color: '#ffffff', margin: '0 0 6px 0', letterSpacing: '-0.01em', lineHeight: 1.3 }}>
              {selectedInst.name}
            </h2>
            <p style={{ fontSize: '0.85rem', color: 'rgba(255,255,255,0.85)', margin: 0, display: 'flex', alignItems: 'center', gap: '6px' }}>
              <i className="fa-solid fa-location-dot" style={{ color: '#60a5fa' }}></i> {selectedInst.location || 'Main Campus'}
            </p>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '16px', paddingTop: '14px', borderTop: '1px solid rgba(255,255,255,0.15)', flexWrap: 'wrap', gap: '12px' }}>
              <div style={{ background: 'rgba(34,197,94,0.18)', border: '1px solid rgba(74,222,128,0.4)', color: '#4ade80', borderRadius: '20px', padding: '5px 14px', fontWeight: '700', fontSize: '0.775rem', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                <i className="fa-solid fa-circle-check"></i> {selectedInst.status} Campus
              </div>

              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  type="button"
                  onClick={() => handleOpenEditInstitution(selectedInst)}
                  style={{ background: 'rgba(255,255,255,0.15)', border: '1px solid rgba(255,255,255,0.3)', color: '#ffffff', fontWeight: '700', fontSize: '0.775rem', borderRadius: '20px', padding: '6px 14px', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '6px', transition: 'all 0.2s ease' }}
                >
                  <i className="fa-solid fa-pen"></i> Edit Campus Details
                </button>

                <button
                  type="button"
                  onClick={() => handleRemoveInstitution(selectedInst.id)}
                  style={{ background: 'rgba(239,68,68,0.15)', border: '1px solid rgba(248,113,113,0.4)', color: '#fca5a5', fontWeight: '700', fontSize: '0.775rem', borderRadius: '20px', padding: '6px 14px', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '6px', transition: 'all 0.2s ease' }}
                >
                  <i className="fa-solid fa-trash-can"></i> Remove Campus
                </button>
              </div>
            </div>
          </div>

          {/* Sub Groups: College Departments OR School Classes */}
          {selectedInst.category === 'College' ? (
            <div>
              <h3 style={{ fontSize: '1.15rem', fontWeight: '800', color: '#0f172a', marginBottom: '14px' }}>
                <i className="fa-solid fa-building-columns" style={{ color: '#7c3aed' }}></i> Department-Wise Modules ({selectedInst.name})
              </h3>
              {(selectedInst.departments || [
                {
                  deptId: 1,
                  deptName: 'Department of Computer Science & Engineering',
                  chapters: [
                    { chapterNumber: 1, title: 'Data Structures & Algorithms', description: 'Arrays, Trees, Graphs and Algorithmic Complexity' },
                    { chapterNumber: 2, title: 'Operating Systems & Cloud Architecture', description: 'Process scheduling, concurrency, virtual memory and AWS fundamentals' }
                  ]
                },
                {
                  deptId: 2,
                  deptName: 'Department of Artificial Intelligence & Data Science',
                  chapters: [
                    { chapterNumber: 1, title: 'Applied Machine Learning & Neural Networks', description: 'Supervised/unsupervised models and Deep Learning' }
                  ]
                }
              ]).map(dept => {
                const dApprovals = (selectedInst.chapterApprovals || {})[dept.deptId] || {};
                return (
                  <div key={dept.deptId} style={{ border: '1px solid #cbd5e1', borderRadius: '16px', marginBottom: '16px', background: '#ffffff', overflow: 'hidden' }}>
                    <div style={{ background: '#faf5ff', padding: '14px 20px', borderBottom: '1px solid #e9d5ff', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                      <div>
                        <h4 style={{ fontSize: '1rem', fontWeight: '800', color: '#581c87', margin: 0 }}>
                          <i className="fa-solid fa-graduation-cap" style={{ color: '#7c3aed' }}></i> {dept.deptName}
                        </h4>
                        <span style={{ fontSize: '0.775rem', color: '#7e22ce', fontWeight: '600' }}>
                          {dept.chapters.filter(c => dApprovals[c.chapterNumber] !== false).length} of {dept.chapters.length} Modules Approved
                        </span>
                      </div>
                      <button
                        onClick={() => handleApproveAllSub(selectedInst.id, dept.deptId)}
                        style={{ borderRadius: '10px', fontWeight: '700', fontSize: '0.775rem', padding: '6px 14px', background: '#7c3aed', color: '#ffffff', border: 'none', cursor: 'pointer' }}
                      >
                        <i className="fa-solid fa-check-double"></i> Approve All ({dept.deptName})
                      </button>
                    </div>

                    <div>
                      {dept.chapters.map(c => {
                        const isApproved = dApprovals[c.chapterNumber] !== false;
                        const displayTitle = c.title.toLowerCase().startsWith('chapter') ? c.title : `Chapter ${c.chapterNumber}: ${c.title}`;
                        return (
                          <div key={c.chapterNumber} style={{ padding: '14px 18px', borderBottom: '1px solid #f1f5f9', background: '#ffffff' }}>
                            <div style={{ fontWeight: '700', fontSize: '0.875rem', color: '#0f172a', display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <i className="fa-solid fa-book-bookmark" style={{ color: '#7c3aed' }}></i> {displayTitle}
                            </div>
                            <div style={{ fontSize: '0.775rem', color: '#64748b', marginTop: '4px' }}>
                              {c.description}
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', gap: '8px', marginTop: '10px', flexWrap: 'wrap' }}>
                              <span style={{ fontSize: '0.725rem', fontWeight: '700', padding: '5px 10px', borderRadius: '8px', background: isApproved ? '#dcfce7' : '#fef3c7', color: isApproved ? '#15803d' : '#b45309' }}>
                                {isApproved ? '✓ Approved for Campus' : '⏳ Pending Approval'}
                              </span>
                              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                                <button
                                  type="button"
                                  onClick={() => handleOpenFormBuilder(selectedInst.id, dept.deptId, c)}
                                  style={{ borderRadius: '10px', fontSize: '0.775rem', fontWeight: '700', padding: '6px 14px', border: '1px solid #7c3aed', background: '#faf5ff', color: '#6b21a8', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                                >
                                  <i className="fa-solid fa-pen-to-square"></i> Edit Content / Google Form
                                </button>
                                <button
                                  onClick={() => handleToggleApproval(selectedInst.id, dept.deptId, c.chapterNumber)}
                                  style={{ borderRadius: '10px', fontSize: '0.775rem', fontWeight: '700', padding: '6px 14px', border: `1px solid ${isApproved ? '#fca5a5' : '#10b981'}`, background: isApproved ? '#fff5f5' : '#10b981', color: isApproved ? '#dc2626' : '#ffffff', cursor: 'pointer' }}
                                >
                                  {isApproved ? '× Revoke Approval' : '✓ Approve Chapter'}
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div>
              <h3 style={{ fontSize: '1.15rem', fontWeight: '800', color: '#0f172a', marginBottom: '14px' }}>
                <i className="fa-solid fa-list-check" style={{ color: '#2563eb' }}></i> Class-Wise Chapter Approvals ({selectedInst.name})
              </h3>
              {(selectedInst.grades || [
                { gradeNum: 3, gradeName: 'CLASS 3rd' },
                { gradeNum: 4, gradeName: 'CLASS 4th' },
                { gradeNum: 5, gradeName: 'CLASS 5th' },
                { gradeNum: 6, gradeName: 'CLASS 6th' },
                { gradeNum: 7, gradeName: 'CLASS 7th' },
                { gradeNum: 8, gradeName: 'CLASS 8th' },
                { gradeNum: 9, gradeName: 'CLASS 9th' },
                { gradeNum: 10, gradeName: 'CLASS 10th' }
              ]).map(g => {
                const gApprovals = (selectedInst.chapterApprovals || {})[g.gradeNum] || {};
                const getRealChaptersForGrade = (gradeNum) => {
                  try {
                    const savedAdmin = localStorage.getItem('lms_admin_courses');
                    if (savedAdmin) {
                      const parsed = JSON.parse(savedAdmin);
                      if (Array.isArray(parsed)) {
                        const match = parsed.find(c => c.gradeNumber === gradeNum);
                        if (match && match.chapters && match.chapters.length > 0) return match.chapters;
                      }
                    }
                  } catch (e) {}

                  if (gradeNum === 3) {
                    return [
                      { id: 301, chapterNumber: 1, title: 'Chapter 1: Computer Fundamentals & Hardware', description: 'Introduction to computer parts, input/output devices, mouse, and keyboard skills.' },
                      { id: 302, chapterNumber: 2, title: 'Chapter 2: Operating System & File Management', description: 'Understanding desktop, files, folders, and operating system basics.' },
                      { id: 303, chapterNumber: 3, title: 'Chapter 3: Paint & Graphic Editing Skills', description: 'Drawing shapes, coloring, editing digital art, and creative painting tools.' },
                      { id: 304, chapterNumber: 4, title: 'Chapter 4: Typing Practice & Speed Mastery', description: 'Home row finger positioning, typing speed drills, and keyboard accuracy.' },
                      { id: 305, chapterNumber: 5, title: 'Chapter 5: Internet Safety & Web Browsing', description: 'Safe web search, URL navigation, and online communication guidelines.' },
                      { id: 306, chapterNumber: 6, title: 'Chapter 6: Practical Lab Projects & Evaluation', description: 'Hands-on practical drills, student portfolio review, and term assessment.' }
                    ];
                  }
                  return [];
                };

                const chaps = selectedInst.customChapters && selectedInst.customChapters.length > 0
                  ? selectedInst.customChapters.map((t, idx) => ({ chapterNumber: idx + 1, title: t, description: 'Custom learning module.' }))
                  : getRealChaptersForGrade(g.gradeNum);

                return (
                  <div key={g.gradeNum} style={{ border: '1px solid #cbd5e1', borderRadius: '16px', marginBottom: '16px', background: '#ffffff', overflow: 'hidden' }}>
                    <div style={{ background: '#f8fafc', padding: '14px 20px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                      <div>
                        <h4 style={{ fontSize: '1rem', fontWeight: '800', color: '#0f172a', margin: 0 }}>
                          <i className="fa-solid fa-chalkboard-user" style={{ color: '#2563eb' }}></i> {g.gradeName}
                        </h4>
                        <span style={{ fontSize: '0.775rem', color: '#64748b', fontWeight: '600' }}>
                          {chaps.filter(c => gApprovals[c.chapterNumber] !== false).length} of {chaps.length} Chapters Approved for {selectedInst.name}
                        </span>
                      </div>
                      <button
                        onClick={() => handleApproveAllSub(selectedInst.id, g.gradeNum)}
                        style={{ borderRadius: '10px', fontWeight: '700', fontSize: '0.775rem', padding: '6px 14px', background: '#2563eb', color: '#ffffff', border: 'none', cursor: 'pointer' }}
                      >
                        <i className="fa-solid fa-check-double"></i> Approve All ({g.gradeName})
                      </button>
                    </div>

                    <div>
                      {chaps.map(c => {
                        const isApproved = gApprovals[c.chapterNumber] !== false;
                        const displayTitle = c.title.toLowerCase().startsWith('chapter') ? c.title : `Chapter ${c.chapterNumber}: ${c.title}`;
                        return (
                          <div key={c.chapterNumber} style={{ padding: '14px 18px', borderBottom: '1px solid #f1f5f9', background: '#ffffff' }}>
                            <div style={{ fontWeight: '700', fontSize: '0.875rem', color: '#0f172a', display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <i className="fa-solid fa-book-bookmark" style={{ color: '#2563eb' }}></i> {displayTitle}
                            </div>
                            <div style={{ fontSize: '0.775rem', color: '#64748b', marginTop: '4px' }}>
                              {c.description}
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', gap: '8px', marginTop: '10px', flexWrap: 'wrap' }}>
                              <span style={{ fontSize: '0.725rem', fontWeight: '700', padding: '5px 10px', borderRadius: '8px', background: isApproved ? '#dcfce7' : '#fef3c7', color: isApproved ? '#15803d' : '#b45309' }}>
                                {isApproved ? '✓ Approved for Campus' : '⏳ Pending Approval'}
                              </span>
                              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                                <button
                                  type="button"
                                  onClick={() => handleOpenFormBuilder(selectedInst.id, g.gradeNum, c)}
                                  style={{ borderRadius: '10px', fontSize: '0.775rem', fontWeight: '700', padding: '6px 14px', border: '1px solid #2563eb', background: '#eff6ff', color: '#1e40af', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                                >
                                  <i className="fa-solid fa-pen-to-square"></i> Edit Content / Google Form
                                </button>
                                <button
                                  onClick={() => handleToggleApproval(selectedInst.id, g.gradeNum, c.chapterNumber)}
                                  style={{ borderRadius: '10px', fontSize: '0.775rem', fontWeight: '700', padding: '6px 14px', border: `1px solid ${isApproved ? '#fca5a5' : '#10b981'}`, background: isApproved ? '#fff5f5' : '#10b981', color: isApproved ? '#dc2626' : '#ffffff', cursor: 'pointer' }}
                                >
                                  {isApproved ? '× Revoke Approval' : '✓ Approve Chapter'}
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Add New School / College Modal */}
      {showAddModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.6)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: '16px' }}>
          <div style={{ background: '#ffffff', borderRadius: '20px', maxWidth: '540px', width: '100%', overflow: 'hidden', boxShadow: '0 20px 40px rgba(0,0,0,0.2)' }}>
            <div style={{ background: '#0f172a', color: '#ffffff', padding: '16px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ color: '#ffffff', fontSize: '1.05rem', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                <i className="fa-solid fa-school" style={{ color: '#60a5fa' }}></i> Add New School or College
              </h3>
              <button onClick={() => setShowAddModal(false)} style={{ background: 'none', border: 'none', color: '#ffffff', fontSize: '1.4rem', cursor: 'pointer' }}>&times;</button>
            </div>
            <form onSubmit={handleCreateInstitution}>
              <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div>
                  <label style={{ fontWeight: '700', fontSize: '0.85rem', color: '#0f172a', display: 'block', marginBottom: '6px' }}>
                    Institution Name <span style={{ color: '#ef4444' }}>*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formName}
                    onChange={e => setFormName(e.target.value)}
                    placeholder="e.g. Oxford International School or Apex College of Tech"
                    style={{ borderRadius: '10px', width: '100%', padding: '10px 14px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                  />
                </div>

                <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                  <div style={{ flex: '1 1 180px' }}>
                    <label style={{ fontWeight: '700', fontSize: '0.85rem', color: '#0f172a', display: 'block', marginBottom: '6px' }}>
                      Category <span style={{ color: '#ef4444' }}>*</span>
                    </label>
                    <select
                      value={formCategory}
                      onChange={e => setFormCategory(e.target.value)}
                      style={{ borderRadius: '10px', width: '100%', padding: '10px 14px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                    >
                      <option value="School">School (K-12)</option>
                      <option value="College">College / Higher Ed</option>
                    </select>
                  </div>
                  <div style={{ flex: '1 1 180px' }}>
                    <label style={{ fontWeight: '700', fontSize: '0.85rem', color: '#0f172a', display: 'block', marginBottom: '6px' }}>
                      Code / ID
                    </label>
                    <input
                      type="text"
                      value={formCode}
                      onChange={e => setFormCode(e.target.value)}
                      placeholder="e.g. GPS-01 or ACT-COLLEGE"
                      style={{ borderRadius: '10px', width: '100%', padding: '10px 14px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                    />
                  </div>
                </div>

                <div>
                  <label style={{ fontWeight: '700', fontSize: '0.85rem', color: '#0f172a', display: 'block', marginBottom: '6px' }}>
                    Location / Address
                  </label>
                  <input
                    type="text"
                    value={formLocation}
                    onChange={e => setFormLocation(e.target.value)}
                    placeholder="e.g. Main Campus, Sector 4, City"
                    style={{ borderRadius: '10px', width: '100%', padding: '10px 14px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                  />
                </div>

                {formCategory === 'School' ? (
                  <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '14px' }}>
                    <div style={{ fontSize: '0.825rem', fontWeight: '800', color: '#0f172a', marginBottom: '6px' }}>
                      🎓 School Grade Setup (Class 3rd to 10th)
                    </div>
                    <label style={{ fontSize: '0.775rem', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '4px' }}>Custom Chapter Names (Comma Separated)</label>
                    <input
                      type="text"
                      value={formSchoolChapters}
                      onChange={e => setFormSchoolChapters(e.target.value)}
                      placeholder="e.g. Hardware Basics, Web Coding, Python Drills"
                      style={{ borderRadius: '8px', width: '100%', padding: '8px 12px', border: '1px solid #cbd5e1', boxSizing: 'border-box', fontSize: '0.825rem' }}
                    />
                  </div>
                ) : (
                  <div style={{ background: '#f3e8ff', border: '1px solid #d8b4fe', borderRadius: '12px', padding: '14px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    <div style={{ fontSize: '0.825rem', fontWeight: '800', color: '#6b21a8' }}>
                      🏛️ College Department Setup
                    </div>
                    <div>
                      <label style={{ fontSize: '0.775rem', fontWeight: '700', color: '#581c87', display: 'block', marginBottom: '4px' }}>Departments / Streams (Comma Separated) *</label>
                      <input
                        type="text"
                        value={formCollegeDepts}
                        onChange={e => setFormCollegeDepts(e.target.value)}
                        placeholder="e.g. Computer Science, AI & Data Science, Information Tech"
                        style={{ borderRadius: '8px', width: '100%', padding: '8px 12px', border: '1px solid #cbd5e1', boxSizing: 'border-box', fontSize: '0.825rem' }}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.775rem', fontWeight: '700', color: '#581c87', display: 'block', marginBottom: '4px' }}>Department Modules / Chapters (Comma Separated)</label>
                      <input
                        type="text"
                        value={formCollegeChapters}
                        onChange={e => setFormCollegeChapters(e.target.value)}
                        placeholder="e.g. Data Structures, Web Engineering, Machine Learning"
                        style={{ borderRadius: '8px', width: '100%', padding: '8px 12px', border: '1px solid #cbd5e1', boxSizing: 'border-box', fontSize: '0.825rem' }}
                      />
                    </div>
                  </div>
                )}
              </div>
              <div style={{ padding: '16px 24px', background: '#f8fafc', borderTop: '1px solid #e2e8f0', display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button type="button" onClick={() => setShowAddModal(false)} style={{ borderRadius: '14px', padding: '8px 18px', border: '1px solid #cbd5e1', background: '#ffffff', cursor: 'pointer' }}>Cancel</button>
                <button type="submit" style={{ borderRadius: '14px', padding: '8px 20px', fontWeight: '700', background: '#2563eb', color: '#ffffff', border: 'none', cursor: 'pointer' }}>
                  <i className="fa-solid fa-plus"></i> Save &amp; Register Institution
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Institution Modal */}
      {showEditModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.6)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: '16px' }}>
          <div style={{ background: '#ffffff', borderRadius: '20px', maxWidth: '500px', width: '100%', overflow: 'hidden', boxShadow: '0 20px 40px rgba(0,0,0,0.2)' }}>
            <div style={{ background: '#0f172a', color: '#ffffff', padding: '16px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ color: '#ffffff', fontSize: '1.05rem', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                <i className="fa-solid fa-pen" style={{ color: '#60a5fa' }}></i> Edit Campus Details
              </h3>
              <button onClick={() => setShowEditModal(false)} style={{ background: 'none', border: 'none', color: '#ffffff', fontSize: '1.4rem', cursor: 'pointer' }}>&times;</button>
            </div>
            <form onSubmit={handleSaveEditInstitution}>
              <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div>
                  <label style={{ fontWeight: '700', fontSize: '0.85rem', color: '#0f172a', display: 'block', marginBottom: '6px' }}>Campus / Institution Name *</label>
                  <input
                    type="text"
                    required
                    value={formName}
                    onChange={e => setFormName(e.target.value)}
                    style={{ borderRadius: '10px', width: '100%', padding: '10px 14px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                  />
                </div>
                <div style={{ display: 'flex', gap: '12px' }}>
                  <div style={{ flex: 1 }}>
                    <label style={{ fontWeight: '700', fontSize: '0.85rem', color: '#0f172a', display: 'block', marginBottom: '6px' }}>Category *</label>
                    <select
                      value={formCategory}
                      onChange={e => setFormCategory(e.target.value)}
                      style={{ borderRadius: '10px', width: '100%', padding: '10px 14px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                    >
                      <option value="School">School (K-12)</option>
                      <option value="College">College / Higher Ed</option>
                    </select>
                  </div>
                  <div style={{ flex: 1 }}>
                    <label style={{ fontWeight: '700', fontSize: '0.85rem', color: '#0f172a', display: 'block', marginBottom: '6px' }}>Code / ID</label>
                    <input
                      type="text"
                      value={formCode}
                      onChange={e => setFormCode(e.target.value)}
                      style={{ borderRadius: '10px', width: '100%', padding: '10px 14px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                    />
                  </div>
                </div>
                <div>
                  <label style={{ fontWeight: '700', fontSize: '0.85rem', color: '#0f172a', display: 'block', marginBottom: '6px' }}>Location / Address</label>
                  <input
                    type="text"
                    value={formLocation}
                    onChange={e => setFormLocation(e.target.value)}
                    style={{ borderRadius: '10px', width: '100%', padding: '10px 14px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                  />
                </div>
              </div>
              <div style={{ padding: '16px 24px', background: '#f8fafc', borderTop: '1px solid #e2e8f0', display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button type="button" onClick={() => setShowEditModal(false)} style={{ borderRadius: '14px', padding: '8px 18px', border: '1px solid #cbd5e1', background: '#ffffff', cursor: 'pointer' }}>Cancel</button>
                <button type="submit" style={{ borderRadius: '14px', padding: '8px 20px', fontWeight: '700', background: '#2563eb', color: '#ffffff', border: 'none', cursor: 'pointer' }}>
                  <i className="fa-solid fa-floppy-disk"></i> Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Google Form Replica Builder Modal */}
      {showFormBuilder && builderContext && (
        <GoogleFormBuilder
          chapterTitle={builderContext.chapter.title}
          initialForm={((institutions.find(i => i.id === builderContext.instId) || {}).chapterForms || {})[`${builderContext.subId}_${builderContext.chapter.chapterNumber}`]}
          onSave={handleSaveFormBuilderData}
          onClose={() => setShowFormBuilder(false)}
        />
      )}
    </div>
  );
};
