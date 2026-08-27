import React, { useState } from 'react';

export const GoogleFormBuilder = ({ initialForm, onSave, onClose, chapterTitle = 'Chapter Content' }) => {
  const [formTitle, setFormTitle] = useState(initialForm?.title || chapterTitle);
  const [formDescription, setFormDescription] = useState(initialForm?.description || 'Form & Lesson content for students.');
  const [themeColor, setThemeColor] = useState(initialForm?.themeColor || '#2563eb');
  const [items, setItems] = useState(initialForm?.items || [
    {
      id: 'item_1',
      type: 'TEXT',
      title: 'Welcome & Learning Objectives',
      content: 'Read through the topics, watch the concept video below, and complete the practice questions.'
    },
    {
      id: 'item_2',
      type: 'VIDEO',
      title: 'Class Video Lesson',
      url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ'
    },
    {
      id: 'item_3',
      type: 'MULTIPLE_CHOICE',
      question: 'Which of the following is an input device?',
      options: ['Keyboard', 'Monitor', 'Printer', 'Speaker'],
      correctAnswer: 0,
      points: 10
    }
  ]);

  const [activeTab, setActiveTab] = useState('EDIT'); // 'EDIT' | 'PREVIEW'
  const [activeItemId, setActiveItemId] = useState(items.length > 0 ? items[0].id : null);

  // Helper to add new item
  const handleAddItem = (type) => {
    const newId = `item_${Date.now()}`;
    let newItem = { id: newId, type };

    switch (type) {
      case 'TEXT':
        newItem.title = 'Untitled Text Block';
        newItem.content = 'Enter detailed description or instructions here...';
        break;
      case 'VIDEO':
        newItem.title = 'Topic Video';
        newItem.url = '';
        break;
      case 'LINK':
        newItem.title = 'Interactive Activity Link';
        newItem.url = 'https://';
        newItem.buttonLabel = 'Open Activity Website';
        break;
      case 'FILE':
        newItem.title = 'Topics Covered PDF Document';
        newItem.url = '';
        newItem.fileName = 'Worksheet.pdf';
        break;
      case 'MULTIPLE_CHOICE':
        newItem.question = 'Untitled Question';
        newItem.options = ['Option 1', 'Option 2', 'Option 3'];
        newItem.correctAnswer = 0;
        newItem.points = 10;
        break;
      case 'CHECKBOX':
        newItem.question = 'Select all that apply';
        newItem.options = ['Option A', 'Option B', 'Option C'];
        newItem.correctAnswers = [0];
        break;
      case 'SHORT_ANSWER':
        newItem.question = 'Short Answer Question';
        newItem.required = true;
        break;
      default:
        break;
    }

    setItems([...items, newItem]);
    setActiveItemId(newId);
  };

  // Move item up/down
  const handleMoveItem = (index, direction) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= items.length) return;
    const updated = [...items];
    const temp = updated[index];
    updated[index] = updated[targetIndex];
    updated[targetIndex] = temp;
    setItems(updated);
  };

  // Duplicate item
  const handleDuplicateItem = (index) => {
    const itemToCopy = items[index];
    const newItem = JSON.parse(JSON.stringify(itemToCopy));
    newItem.id = `item_${Date.now()}`;
    newItem.title = (newItem.title || newItem.question || 'Copy') + ' (Copy)';
    const updated = [...items];
    updated.splice(index + 1, 0, newItem);
    setItems(updated);
    setActiveItemId(newItem.id);
  };

  // Delete item
  const handleDeleteItem = (id) => {
    if (items.length === 1) {
      alert('A form must have at least one element.');
      return;
    }
    setItems(items.filter(i => i.id !== id));
  };

  // Update item field
  const handleUpdateItem = (id, field, value) => {
    setItems(items.map(item => {
      if (item.id === id) {
        return { ...item, [field]: value };
      }
      return item;
    }));
  };

  // Handle option update for MC / Checkbox
  const handleOptionChange = (itemId, optIndex, value) => {
    setItems(items.map(item => {
      if (item.id === itemId) {
        const newOpts = [...(item.options || [])];
        newOpts[optIndex] = value;
        return { ...item, options: newOpts };
      }
      return item;
    }));
  };

  const handleAddOption = (itemId) => {
    setItems(items.map(item => {
      if (item.id === itemId) {
        const newOpts = [...(item.options || []), `Option ${(item.options || []).length + 1}`];
        return { ...item, options: newOpts };
      }
      return item;
    }));
  };

  const handleRemoveOption = (itemId, optIndex) => {
    setItems(items.map(item => {
      if (item.id === itemId && (item.options || []).length > 1) {
        const newOpts = item.options.filter((_, idx) => idx !== optIndex);
        let newCorrect = item.correctAnswer;
        if (newCorrect >= newOpts.length) newCorrect = 0;
        return { ...item, options: newOpts, correctAnswer: newCorrect };
      }
      return item;
    }));
  };

  // Save form
  const handleSave = () => {
    const formData = {
      title: formTitle,
      description: formDescription,
      themeColor,
      updatedAt: new Date().toISOString(),
      items
    };
    onSave(formData);
  };

  // Helper to extract YouTube embed URL
  const getYoutubeEmbedUrl = (urlStr) => {
    if (!urlStr) return null;
    let match = urlStr.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/);
    return match ? `https://www.youtube.com/embed/${match[1]}` : null;
  };

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.75)', backdropFilter: 'blur(6px)', zIndex: 9999, display: 'flex', justifyContent: 'center', alignItems: 'flex-start', overflowY: 'auto', padding: '24px 16px' }}>
      <div style={{ background: '#f0f2f5', borderRadius: '24px', maxWidth: '840px', width: '100%', minHeight: '85vh', boxShadow: '0 25px 60px rgba(0,0,0,0.3)', overflow: 'hidden', display: 'flex', flexDirection: 'column', margin: 'auto' }}>
        
        {/* Top Control Navigation Header */}
        <div style={{ background: '#ffffff', padding: '16px 24px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', sticky: 'top', top: 0, zIndex: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{ width: '40px', height: '40px', borderRadius: '12px', background: themeColor, color: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem', fontWeight: '800' }}>
              <i className="fa-solid fa-square-poll-vertical"></i>
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: '800', color: '#0f172a' }}>
                Form &amp; Content Builder
              </h3>
              <span style={{ fontSize: '0.775rem', color: '#64748b', fontWeight: '600' }}>
                Editing: {chapterTitle}
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            {/* Mode Switcher */}
            <div style={{ display: 'inline-flex', background: '#f1f5f9', padding: '4px', borderRadius: '12px', gap: '4px' }}>
              <button
                type="button"
                onClick={() => setActiveTab('EDIT')}
                style={{ padding: '6px 16px', borderRadius: '9px', border: 'none', fontSize: '0.8rem', fontWeight: '700', cursor: 'pointer', background: activeTab === 'EDIT' ? '#ffffff' : 'transparent', color: activeTab === 'EDIT' ? themeColor : '#64748b', boxShadow: activeTab === 'EDIT' ? '0 2px 6px rgba(0,0,0,0.08)' : 'none' }}
              >
                <i className="fa-solid fa-pen"></i> Edit Form
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('PREVIEW')}
                style={{ padding: '6px 16px', borderRadius: '9px', border: 'none', fontSize: '0.8rem', fontWeight: '700', cursor: 'pointer', background: activeTab === 'PREVIEW' ? '#ffffff' : 'transparent', color: activeTab === 'PREVIEW' ? themeColor : '#64748b', boxShadow: activeTab === 'PREVIEW' ? '0 2px 6px rgba(0,0,0,0.08)' : 'none' }}
              >
                <i className="fa-solid fa-eye"></i> Student Preview
              </button>
            </div>

            <button
              type="button"
              onClick={handleSave}
              style={{ background: themeColor, color: '#ffffff', border: 'none', padding: '8px 20px', borderRadius: '12px', fontWeight: '800', fontSize: '0.85rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px', boxShadow: `0 4px 14px ${themeColor}40` }}
            >
              <i className="fa-solid fa-floppy-disk"></i> Save &amp; Publish
            </button>

            <button
              type="button"
              onClick={onClose}
              style={{ background: '#f1f5f9', border: 'none', width: '36px', height: '36px', borderRadius: '50%', color: '#64748b', fontSize: '1.1rem', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            >
              &times;
            </button>
          </div>
        </div>

        {/* Main Content Area */}
        <div style={{ padding: '24px', flex: 1, display: 'flex', gap: '20px', flexWrap: 'wrap' }}>
          
          {/* Main Form Sheet */}
          <div style={{ flex: '1 1 500px', display: 'flex', flexDirection: 'column', gap: '16px' }}>

            {/* Google Form Header Card */}
            <div style={{ background: '#ffffff', borderRadius: '18px', borderTop: `10px solid ${themeColor}`, padding: '24px', boxShadow: '0 4px 12px rgba(0,0,0,0.03)' }}>
              {activeTab === 'EDIT' ? (
                <>
                  <input
                    type="text"
                    value={formTitle}
                    onChange={e => setFormTitle(e.target.value)}
                    placeholder="Form Title"
                    style={{ width: '100%', fontSize: '1.5rem', fontWeight: '800', border: 'none', borderBottom: '2px solid #e2e8f0', outline: 'none', paddingBottom: '8px', color: '#0f172a', boxSizing: 'border-box' }}
                  />
                  <textarea
                    rows={2}
                    value={formDescription}
                    onChange={e => setFormDescription(e.target.value)}
                    placeholder="Form description / instructions..."
                    style={{ width: '100%', marginTop: '12px', fontSize: '0.9rem', border: 'none', borderBottom: '1px solid #e2e8f0', outline: 'none', color: '#475569', resize: 'vertical', boxSizing: 'border-box' }}
                  />
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: '14px' }}>
                    <span style={{ fontSize: '0.75rem', fontWeight: '700', color: '#64748b' }}>Theme Accent:</span>
                    {['#2563eb', '#7c3aed', '#059669', '#d97706', '#dc2626'].map(c => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setThemeColor(c)}
                        style={{ width: '22px', height: '22px', borderRadius: '50%', background: c, border: themeColor === c ? '3px solid #0f172a' : 'none', cursor: 'pointer' }}
                      />
                    ))}
                  </div>
                </>
              ) : (
                <>
                  <h1 style={{ margin: '0 0 8px 0', fontSize: '1.6rem', fontWeight: '800', color: '#0f172a' }}>{formTitle}</h1>
                  <p style={{ margin: 0, fontSize: '0.9rem', color: '#475569', lineHeight: 1.5 }}>{formDescription}</p>
                </>
              )}
            </div>

            {/* Render Items */}
            {items.map((item, index) => {
              const isSelected = activeItemId === item.id;
              return (
                <div
                  key={item.id}
                  onClick={() => setActiveItemId(item.id)}
                  style={{
                    background: '#ffffff',
                    borderRadius: '18px',
                    padding: '20px 24px',
                    boxShadow: isSelected ? '0 6px 20px rgba(0,0,0,0.06)' : '0 2px 6px rgba(0,0,0,0.02)',
                    border: activeTab === 'EDIT' && isSelected ? `2px solid ${themeColor}` : '1px solid #e2e8f0',
                    borderLeft: activeTab === 'EDIT' && isSelected ? `8px solid ${themeColor}` : '1px solid #e2e8f0',
                    transition: 'all 0.2s ease',
                    position: 'relative'
                  }}
                >
                  {/* EDIT MODE CONTENT */}
                  {activeTab === 'EDIT' ? (
                    <div>
                      {/* Drag & Controls Header Bar */}
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', borderBottom: '1px solid #f1f5f9', paddingBottom: '10px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span style={{ fontSize: '0.7rem', fontWeight: '800', padding: '3px 10px', borderRadius: '8px', background: `${themeColor}15`, color: themeColor, textTransform: 'uppercase' }}>
                            {item.type.replace('_', ' ')}
                          </span>
                          <span style={{ fontSize: '0.75rem', color: '#94a3b8', fontWeight: '600' }}>
                            Item #{index + 1}
                          </span>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <button
                            type="button"
                            disabled={index === 0}
                            onClick={(e) => { e.stopPropagation(); handleMoveItem(index, -1); }}
                            style={{ background: 'none', border: 'none', color: index === 0 ? '#cbd5e1' : '#64748b', cursor: 'pointer', padding: '4px 8px' }}
                            title="Move Up"
                          >
                            <i className="fa-solid fa-arrow-up"></i>
                          </button>
                          <button
                            type="button"
                            disabled={index === items.length - 1}
                            onClick={(e) => { e.stopPropagation(); handleMoveItem(index, 1); }}
                            style={{ background: 'none', border: 'none', color: index === items.length - 1 ? '#cbd5e1' : '#64748b', cursor: 'pointer', padding: '4px 8px' }}
                            title="Move Down"
                          >
                            <i className="fa-solid fa-arrow-down"></i>
                          </button>
                          <button
                            type="button"
                            onClick={(e) => { e.stopPropagation(); handleDuplicateItem(index); }}
                            style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', padding: '4px 8px' }}
                            title="Duplicate"
                          >
                            <i className="fa-regular fa-copy"></i>
                          </button>
                          <button
                            type="button"
                            onClick={(e) => { e.stopPropagation(); handleDeleteItem(item.id); }}
                            style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', padding: '4px 8px' }}
                            title="Delete Item"
                          >
                            <i className="fa-solid fa-trash-can"></i>
                          </button>
                        </div>
                      </div>

                      {/* ITEM FIELDS BY TYPE */}
                      {item.type === 'TEXT' && (
                        <div>
                          <input
                            type="text"
                            value={item.title || ''}
                            onChange={e => handleUpdateItem(item.id, 'title', e.target.value)}
                            placeholder="Heading Title"
                            style={{ width: '100%', fontWeight: '700', fontSize: '1.05rem', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '8px 12px', marginBottom: '10px', boxSizing: 'border-box' }}
                          />
                          <textarea
                            rows={3}
                            value={item.content || ''}
                            onChange={e => handleUpdateItem(item.id, 'content', e.target.value)}
                            placeholder="Enter paragraph text or instructions..."
                            style={{ width: '100%', fontSize: '0.875rem', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '8px 12px', boxSizing: 'border-box' }}
                          />
                        </div>
                      )}

                      {item.type === 'VIDEO' && (
                        <div>
                          <label style={{ fontSize: '0.8rem', fontWeight: '700', color: '#0f172a', display: 'block', marginBottom: '4px' }}>Video Title</label>
                          <input
                            type="text"
                            value={item.title || ''}
                            onChange={e => handleUpdateItem(item.id, 'title', e.target.value)}
                            placeholder="Video Title"
                            style={{ width: '100%', fontWeight: '700', fontSize: '0.95rem', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '8px 12px', marginBottom: '10px', boxSizing: 'border-box' }}
                          />
                          <label style={{ fontSize: '0.8rem', fontWeight: '700', color: '#0f172a', display: 'block', marginBottom: '4px' }}>YouTube or Video URL</label>
                          <input
                            type="text"
                            value={item.url || ''}
                            onChange={e => handleUpdateItem(item.id, 'url', e.target.value)}
                            placeholder="e.g. https://www.youtube.com/watch?v=..."
                            style={{ width: '100%', fontSize: '0.875rem', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '8px 12px', boxSizing: 'border-box' }}
                          />
                          {getYoutubeEmbedUrl(item.url) && (
                            <div style={{ marginTop: '12px', borderRadius: '12px', overflow: 'hidden', height: '180px' }}>
                              <iframe title="preview" src={getYoutubeEmbedUrl(item.url)} width="100%" height="100%" frameBorder="0" allowFullScreen />
                            </div>
                          )}
                        </div>
                      )}

                      {item.type === 'LINK' && (
                        <div>
                          <label style={{ fontSize: '0.8rem', fontWeight: '700', color: '#0f172a', display: 'block', marginBottom: '4px' }}>Link / Activity Name</label>
                          <input
                            type="text"
                            value={item.title || ''}
                            onChange={e => handleUpdateItem(item.id, 'title', e.target.value)}
                            placeholder="Link Title"
                            style={{ width: '100%', fontWeight: '700', fontSize: '0.95rem', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '8px 12px', marginBottom: '10px', boxSizing: 'border-box' }}
                          />
                          <label style={{ fontSize: '0.8rem', fontWeight: '700', color: '#0f172a', display: 'block', marginBottom: '4px' }}>Destination Web URL</label>
                          <input
                            type="text"
                            value={item.url || ''}
                            onChange={e => handleUpdateItem(item.id, 'url', e.target.value)}
                            placeholder="https://example.com"
                            style={{ width: '100%', fontSize: '0.875rem', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '8px 12px', boxSizing: 'border-box' }}
                          />
                        </div>
                      )}

                      {item.type === 'FILE' && (
                        <div>
                          <label style={{ fontSize: '0.8rem', fontWeight: '700', color: '#0f172a', display: 'block', marginBottom: '4px' }}>Document / File Name</label>
                          <input
                            type="text"
                            value={item.title || ''}
                            onChange={e => handleUpdateItem(item.id, 'title', e.target.value)}
                            placeholder="Document Title"
                            style={{ width: '100%', fontWeight: '700', fontSize: '0.95rem', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '8px 12px', marginBottom: '10px', boxSizing: 'border-box' }}
                          />
                          <label style={{ fontSize: '0.8rem', fontWeight: '700', color: '#0f172a', display: 'block', marginBottom: '4px' }}>File URL (PDF / DOC)</label>
                          <input
                            type="text"
                            value={item.url || ''}
                            onChange={e => handleUpdateItem(item.id, 'url', e.target.value)}
                            placeholder="e.g. /uploads/chapter1.pdf"
                            style={{ width: '100%', fontSize: '0.875rem', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '8px 12px', boxSizing: 'border-box' }}
                          />
                        </div>
                      )}

                      {item.type === 'MULTIPLE_CHOICE' && (
                        <div>
                          <label style={{ fontSize: '0.8rem', fontWeight: '700', color: '#0f172a', display: 'block', marginBottom: '4px' }}>Question Prompt</label>
                          <input
                            type="text"
                            value={item.question || ''}
                            onChange={e => handleUpdateItem(item.id, 'question', e.target.value)}
                            placeholder="Question Prompt"
                            style={{ width: '100%', fontWeight: '700', fontSize: '1rem', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '8px 12px', marginBottom: '14px', boxSizing: 'border-box' }}
                          />

                          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                            {(item.options || []).map((opt, optIdx) => (
                              <div key={optIdx} style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                <input
                                  type="radio"
                                  name={`correct_${item.id}`}
                                  checked={item.correctAnswer === optIdx}
                                  onChange={() => handleUpdateItem(item.id, 'correctAnswer', optIdx)}
                                  title="Mark as Correct Answer"
                                />
                                <input
                                  type="text"
                                  value={opt}
                                  onChange={e => handleOptionChange(item.id, optIdx, e.target.value)}
                                  style={{ flex: 1, padding: '6px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.85rem' }}
                                />
                                {(item.options || []).length > 1 && (
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveOption(item.id, optIdx)}
                                    style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer' }}
                                  >
                                    &times;
                                  </button>
                                )}
                              </div>
                            ))}
                          </div>

                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '12px' }}>
                            <button
                              type="button"
                              onClick={() => handleAddOption(item.id)}
                              style={{ background: 'none', border: 'none', color: themeColor, fontWeight: '700', fontSize: '0.8rem', cursor: 'pointer' }}
                            >
                              <i className="fa-solid fa-plus"></i> Add Option
                            </button>
                            <span style={{ fontSize: '0.75rem', color: '#64748b', fontStyle: 'italic' }}>
                              Radio selection = Correct Answer
                            </span>
                          </div>
                        </div>
                      )}

                      {item.type === 'CHECKBOX' && (
                        <div>
                          <label style={{ fontSize: '0.8rem', fontWeight: '700', color: '#0f172a', display: 'block', marginBottom: '4px' }}>Question Prompt (Checkboxes)</label>
                          <input
                            type="text"
                            value={item.question || ''}
                            onChange={e => handleUpdateItem(item.id, 'question', e.target.value)}
                            placeholder="Checkboxes Prompt"
                            style={{ width: '100%', fontWeight: '700', fontSize: '1rem', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '8px 12px', marginBottom: '14px', boxSizing: 'border-box' }}
                          />

                          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                            {(item.options || []).map((opt, optIdx) => (
                              <div key={optIdx} style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                <input type="checkbox" disabled />
                                <input
                                  type="text"
                                  value={opt}
                                  onChange={e => handleOptionChange(item.id, optIdx, e.target.value)}
                                  style={{ flex: 1, padding: '6px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.85rem' }}
                                />
                                {(item.options || []).length > 1 && (
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveOption(item.id, optIdx)}
                                    style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer' }}
                                  >
                                    &times;
                                  </button>
                                )}
                              </div>
                            ))}
                          </div>

                          <button
                            type="button"
                            onClick={() => handleAddOption(item.id)}
                            style={{ background: 'none', border: 'none', color: themeColor, fontWeight: '700', fontSize: '0.8rem', cursor: 'pointer', marginTop: '10px' }}
                          >
                            <i className="fa-solid fa-plus"></i> Add Checkbox Option
                          </button>
                        </div>
                      )}

                      {item.type === 'SHORT_ANSWER' && (
                        <div>
                          <label style={{ fontSize: '0.8rem', fontWeight: '700', color: '#0f172a', display: 'block', marginBottom: '4px' }}>Short Answer Prompt</label>
                          <input
                            type="text"
                            value={item.question || ''}
                            onChange={e => handleUpdateItem(item.id, 'question', e.target.value)}
                            placeholder="Question Prompt"
                            style={{ width: '100%', fontWeight: '700', fontSize: '1rem', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '8px 12px', marginBottom: '10px', boxSizing: 'border-box' }}
                          />
                          <div style={{ background: '#f8fafc', border: '1px dashed #cbd5e1', borderRadius: '8px', padding: '10px 14px', fontSize: '0.825rem', color: '#94a3b8' }}>
                            Student short answer text entry area
                          </div>
                        </div>
                      )}

                    </div>
                  ) : (
                    /* PREVIEW MODE CONTENT */
                    <div>
                      {item.type === 'TEXT' && (
                        <div>
                          <h3 style={{ margin: '0 0 6px 0', fontSize: '1.15rem', fontWeight: '800', color: '#0f172a' }}>{item.title}</h3>
                          <p style={{ margin: 0, fontSize: '0.875rem', color: '#475569', lineHeight: 1.5 }}>{item.content}</p>
                        </div>
                      )}

                      {item.type === 'VIDEO' && (
                        <div>
                          <h4 style={{ margin: '0 0 10px 0', fontSize: '1rem', fontWeight: '700', color: '#0f172a' }}>
                            <i className="fa-solid fa-video" style={{ color: themeColor, marginRight: '8px' }}></i>
                            {item.title}
                          </h4>
                          {getYoutubeEmbedUrl(item.url) ? (
                            <div style={{ borderRadius: '14px', overflow: 'hidden', height: '240px' }}>
                              <iframe title="video" src={getYoutubeEmbedUrl(item.url)} width="100%" height="100%" frameBorder="0" allowFullScreen />
                            </div>
                          ) : (
                            <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '16px', textStyle: 'italic', color: '#64748b' }}>
                              Video URL: {item.url || 'No URL specified'}
                            </div>
                          )}
                        </div>
                      )}

                      {item.type === 'LINK' && (
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#f0f7ff', border: '1.5px solid #bfdbfe', borderRadius: '14px', padding: '14px 18px' }}>
                          <div>
                            <h4 style={{ margin: '0 0 2px 0', fontSize: '0.95rem', fontWeight: '800', color: '#1e40af' }}>{item.title}</h4>
                            <span style={{ fontSize: '0.75rem', color: '#3b82f6' }}>{item.url}</span>
                          </div>
                          <a href={item.url} target="_blank" rel="noreferrer" style={{ background: themeColor, color: '#ffffff', textDecoration: 'none', padding: '8px 16px', borderRadius: '10px', fontWeight: '700', fontSize: '0.8rem' }}>
                            Open Resource <i className="fa-solid fa-arrow-up-right-from-square" style={{ marginLeft: '4px' }}></i>
                          </a>
                        </div>
                      )}

                      {item.type === 'FILE' && (
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#faf5ff', border: '1.5px solid #e9d5ff', borderRadius: '14px', padding: '14px 18px' }}>
                          <div>
                            <h4 style={{ margin: '0 0 2px 0', fontSize: '0.95rem', fontWeight: '800', color: '#6b21a8' }}>{item.title}</h4>
                            <span style={{ fontSize: '0.75rem', color: '#7e22ce' }}>{item.url || 'Document Attachment'}</span>
                          </div>
                          <button type="button" style={{ background: '#7c3aed', color: '#ffffff', border: 'none', padding: '8px 16px', borderRadius: '10px', fontWeight: '700', fontSize: '0.8rem' }}>
                            View PDF <i className="fa-solid fa-file-pdf" style={{ marginLeft: '4px' }}></i>
                          </button>
                        </div>
                      )}

                      {item.type === 'MULTIPLE_CHOICE' && (
                        <div>
                          <h4 style={{ margin: '0 0 12px 0', fontSize: '1rem', fontWeight: '800', color: '#0f172a' }}>{item.question}</h4>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                            {(item.options || []).map((opt, idx) => (
                              <label key={idx} style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '10px 14px', border: '1px solid #cbd5e1', borderRadius: '10px', background: '#ffffff', cursor: 'pointer', fontSize: '0.875rem' }}>
                                <input type="radio" name={`preview_${item.id}`} />
                                {opt}
                              </label>
                            ))}
                          </div>
                        </div>
                      )}

                      {item.type === 'CHECKBOX' && (
                        <div>
                          <h4 style={{ margin: '0 0 12px 0', fontSize: '1rem', fontWeight: '800', color: '#0f172a' }}>{item.question}</h4>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                            {(item.options || []).map((opt, idx) => (
                              <label key={idx} style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '10px 14px', border: '1px solid #cbd5e1', borderRadius: '10px', background: '#ffffff', cursor: 'pointer', fontSize: '0.875rem' }}>
                                <input type="checkbox" />
                                {opt}
                              </label>
                            ))}
                          </div>
                        </div>
                      )}

                      {item.type === 'SHORT_ANSWER' && (
                        <div>
                          <h4 style={{ margin: '0 0 10px 0', fontSize: '1rem', fontWeight: '800', color: '#0f172a' }}>{item.question}</h4>
                          <input type="text" placeholder="Your answer..." style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '0.875rem', boxSizing: 'border-box' }} />
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Floating Google Form Controls Bar (Side Panel) */}
          {activeTab === 'EDIT' && (
            <div style={{ width: '220px', display: 'flex', flexDirection: 'column', gap: '8px', sticky: 'top', top: '80px', height: 'fit-content' }}>
              <div style={{ background: '#ffffff', borderRadius: '18px', padding: '16px', boxShadow: '0 4px 12px rgba(0,0,0,0.03)', border: '1px solid #e2e8f0' }}>
                <span style={{ fontSize: '0.75rem', fontWeight: '800', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em', display: 'block', marginBottom: '12px' }}>
                  + Add Form Elements
                </span>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <button
                    type="button"
                    onClick={() => handleAddItem('TEXT')}
                    style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '9px 12px', borderRadius: '10px', border: '1px solid #e2e8f0', background: '#ffffff', fontSize: '0.8rem', fontWeight: '700', color: '#0f172a', cursor: 'pointer', textAlign: 'left' }}
                  >
                    <i className="fa-solid fa-paragraph" style={{ color: '#2563eb', width: '16px' }}></i> Text / Header
                  </button>

                  <button
                    type="button"
                    onClick={() => handleAddItem('VIDEO')}
                    style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '9px 12px', borderRadius: '10px', border: '1px solid #e2e8f0', background: '#ffffff', fontSize: '0.8rem', fontWeight: '700', color: '#0f172a', cursor: 'pointer', textAlign: 'left' }}
                  >
                    <i className="fa-solid fa-video" style={{ color: '#dc2626', width: '16px' }}></i> Video Lesson
                  </button>

                  <button
                    type="button"
                    onClick={() => handleAddItem('LINK')}
                    style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '9px 12px', borderRadius: '10px', border: '1px solid #e2e8f0', background: '#ffffff', fontSize: '0.8rem', fontWeight: '700', color: '#0f172a', cursor: 'pointer', textAlign: 'left' }}
                  >
                    <i className="fa-solid fa-link" style={{ color: '#059669', width: '16px' }}></i> Web Link
                  </button>

                  <button
                    type="button"
                    onClick={() => handleAddItem('FILE')}
                    style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '9px 12px', borderRadius: '10px', border: '1px solid #e2e8f0', background: '#ffffff', fontSize: '0.8rem', fontWeight: '700', color: '#0f172a', cursor: 'pointer', textAlign: 'left' }}
                  >
                    <i className="fa-solid fa-file-pdf" style={{ color: '#7c3aed', width: '16px' }}></i> Document / PDF
                  </button>

                  <button
                    type="button"
                    onClick={() => handleAddItem('MULTIPLE_CHOICE')}
                    style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '9px 12px', borderRadius: '10px', border: '1px solid #e2e8f0', background: '#ffffff', fontSize: '0.8rem', fontWeight: '700', color: '#0f172a', cursor: 'pointer', textAlign: 'left' }}
                  >
                    <i className="fa-solid fa-circle-dot" style={{ color: '#d97706', width: '16px' }}></i> Multiple Choice
                  </button>

                  <button
                    type="button"
                    onClick={() => handleAddItem('CHECKBOX')}
                    style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '9px 12px', borderRadius: '10px', border: '1px solid #e2e8f0', background: '#ffffff', fontSize: '0.8rem', fontWeight: '700', color: '#0f172a', cursor: 'pointer', textAlign: 'left' }}
                  >
                    <i className="fa-solid fa-square-check" style={{ color: '#0891b2', width: '16px' }}></i> Checkboxes
                  </button>

                  <button
                    type="button"
                    onClick={() => handleAddItem('SHORT_ANSWER')}
                    style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '9px 12px', borderRadius: '10px', border: '1px solid #e2e8f0', background: '#ffffff', fontSize: '0.8rem', fontWeight: '700', color: '#0f172a', cursor: 'pointer', textAlign: 'left' }}
                  >
                    <i className="fa-solid fa-align-left" style={{ color: '#4f46e5', width: '16px' }}></i> Short Answer
                  </button>
                </div>
              </div>
            </div>
          )}

        </div>

      </div>
    </div>
  );
};
