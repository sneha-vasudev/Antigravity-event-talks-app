// JavaScript Controller for BigQuery Release Notes App

document.addEventListener('DOMContentLoaded', () => {
    // State
    let allNotes = [];
    let filteredNotes = [];
    let selectedNoteId = null;
    let activeFilter = 'all';
    let searchQuery = '';

    // Cache elements
    const btnRefresh = document.getElementById('btn-refresh');
    const refreshIcon = document.getElementById('refresh-icon');
    const lastUpdatedText = document.getElementById('last-updated-text');
    const searchInput = document.getElementById('search-input');
    const btnClearSearch = document.getElementById('btn-clear-search');
    const filterPillsContainer = document.getElementById('filter-pills-container');
    const feedLoader = document.getElementById('feed-loader');
    const emptyState = document.getElementById('empty-state');
    const btnResetFilters = document.getElementById('btn-reset-filters');
    const notesTimeline = document.getElementById('notes-timeline');
    
    // Composer elements
    const composerPreview = document.getElementById('composer-preview');
    const previewDate = document.getElementById('preview-date');
    const previewType = document.getElementById('preview-type');
    const previewText = document.getElementById('preview-text');
    const tweetTextarea = document.getElementById('tweet-text');
    const charCount = document.getElementById('char-count');
    const charProgress = document.getElementById('char-progress');
    const btnTweet = document.getElementById('btn-tweet');
    const btnCopyTweet = document.getElementById('btn-copy-tweet');
    
    // Toast notification
    const toast = document.getElementById('toast');
    const toastMessage = document.getElementById('toast-message');
    const toastIcon = document.getElementById('toast-icon');

    // Init
    init();

    function init() {
        // Event Listeners
        btnRefresh.addEventListener('click', () => fetchReleaseNotes(true));
        searchInput.addEventListener('input', handleSearchInput);
        btnClearSearch.addEventListener('click', clearSearch);
        btnResetFilters.addEventListener('click', resetFilters);
        tweetTextarea.addEventListener('input', handleTweetTextareaInput);
        btnTweet.addEventListener('click', shareOnTwitter);
        btnCopyTweet.addEventListener('click', copyTweetToClipboard);
        
        // Setup Filter Pills
        const pills = filterPillsContainer.querySelectorAll('.pill');
        pills.forEach(pill => {
            pill.addEventListener('click', () => {
                pills.forEach(p => p.classList.remove('active'));
                pill.classList.add('active');
                activeFilter = pill.getAttribute('data-type');
                applyFiltersAndSearch();
            });
        });

        // Load Initial Data
        fetchReleaseNotes(false);
    }

    // Load notes from backend API
    async function fetchReleaseNotes(forceRefresh = false) {
        try {
            // Start spinner & loader
            refreshIcon.classList.add('spinning');
            btnRefresh.disabled = true;
            notesTimeline.innerHTML = '';
            emptyState.classList.add('hidden');
            feedLoader.classList.remove('hidden');

            const url = `/api/release-notes?refresh=${forceRefresh}`;
            const response = await fetch(url);
            
            if (!response.ok) {
                throw new Error(`Server responded with ${response.status}`);
            }
            
            const data = await response.json();
            
            if (data.success) {
                allNotes = data.notes;
                
                // Format last updated time
                const date = new Date(data.last_updated * 1000);
                lastUpdatedText.textContent = `Updated: ${date.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}`;
                
                applyFiltersAndSearch();
                showToast(forceRefresh ? "Feed refreshed successfully!" : "Release notes loaded!");
            } else {
                throw new Error(data.error || "Failed to load release notes");
            }
        } catch (error) {
            console.error("Error fetching release notes:", error);
            showToast(`Error: ${error.message}`, true);
            
            // Show empty state with error details
            notesTimeline.innerHTML = '';
            feedLoader.classList.add('hidden');
            emptyState.classList.remove('hidden');
            emptyState.querySelector('h3').textContent = "Error Loading Feed";
            emptyState.querySelector('p').textContent = error.message;
        } finally {
            // Stop spinner & loader
            refreshIcon.classList.remove('spinning');
            btnRefresh.disabled = false;
            feedLoader.classList.add('hidden');
        }
    }

    // Apply Filter & Search query on notes list
    function applyFiltersAndSearch() {
        filteredNotes = allNotes.filter(note => {
            // Apply Type Filter
            // Match tag type. Treat others like general update
            const typeMatches = activeFilter === 'all' || 
                (activeFilter === 'Update' && !['Feature', 'Issue', 'Deprecation', 'Breaking Change'].includes(note.type)) ||
                note.type === activeFilter;
            
            // Apply Search Query
            const textToSearch = `${note.date} ${note.type} ${note.text}`.toLowerCase();
            const queryMatches = !searchQuery || textToSearch.includes(searchQuery.toLowerCase());
            
            return typeMatches && queryMatches;
        });

        renderFeed();
    }

    // Render cards to timeline
    function renderFeed() {
        notesTimeline.innerHTML = '';
        
        if (filteredNotes.length === 0) {
            emptyState.classList.remove('hidden');
            emptyState.querySelector('h3').textContent = "No release notes found";
            emptyState.querySelector('p').textContent = "Try resetting your search query or filter criteria.";
            return;
        }
        
        emptyState.classList.add('hidden');
        
        filteredNotes.forEach(note => {
            const card = document.createElement('div');
            card.className = `release-card ${selectedNoteId === note.id ? 'selected-for-tweet' : ''}`;
            card.setAttribute('data-id', note.id);
            card.setAttribute('data-update-type', note.type);
            
            // Map badge classes
            let badgeClass = 'badge-update';
            if (note.type === 'Feature') badgeClass = 'badge-feature';
            else if (note.type === 'Issue') badgeClass = 'badge-issue';
            else if (note.type === 'Deprecation') badgeClass = 'badge-deprecation';
            else if (note.type === 'Breaking Change') badgeClass = 'badge-breaking';

            card.innerHTML = `
                <div class="card-header">
                    <div class="card-meta">
                        <span class="card-date">${note.date}</span>
                        <span class="badge ${badgeClass}">${note.type}</span>
                    </div>
                    <div class="select-wrapper" title="Select for X/Twitter broadcast">
                        <i class="fa-solid fa-check"></i>
                    </div>
                </div>
                <div class="card-body">
                    ${note.html}
                </div>
                <div class="card-actions">
                    <a href="${note.link}" target="_blank" class="note-origin-link" title="Open official documentation">
                        <i class="fa-solid fa-arrow-up-right-from-square"></i>
                        <span>Docs Source</span>
                    </a>
                    <div class="card-action-btns">
                        <button class="action-icon-btn btn-copy-link" title="Copy link to this release note">
                            <i class="fa-regular fa-copy"></i>
                        </button>
                        <button class="action-icon-btn btn-tweet-action ${selectedNoteId === note.id ? 'selected-for-tweet' : ''}" title="Draft tweet for this note">
                            <i class="fa-brands fa-x-twitter"></i>
                        </button>
                    </div>
                </div>
            `;
            
            // Add click events
            // Selecting card
            card.addEventListener('click', (e) => {
                // If user clicked link, don't trigger selection
                if (e.target.closest('a') || e.target.closest('.btn-copy-link')) {
                    return;
                }
                selectNoteForTweet(note);
            });
            
            // Copy link button
            card.querySelector('.btn-copy-link').addEventListener('click', (e) => {
                e.stopPropagation();
                copyToClipboard(note.link, "Release note link copied!");
            });
            
            notesTimeline.appendChild(card);
        });
    }

    // Select release note and generate automatic draft tweet
    function selectNoteForTweet(note) {
        selectedNoteId = note.id;
        
        // Highlight selection on cards
        document.querySelectorAll('.release-card').forEach(card => {
            if (card.getAttribute('data-id') === note.id) {
                card.classList.add('selected-for-tweet');
                card.querySelector('.btn-tweet-action').classList.add('selected-for-tweet');
            } else {
                card.classList.remove('selected-for-tweet');
                card.querySelector('.btn-tweet-action').classList.remove('selected-for-tweet');
            }
        });

        // Update composer preview panel
        composerPreview.classList.remove('empty');
        composerPreview.querySelector('.preview-placeholder').classList.add('hidden');
        
        const previewContent = composerPreview.querySelector('.preview-content');
        previewContent.classList.remove('hidden');
        
        previewDate.textContent = note.date;
        previewType.textContent = note.type;
        
        // Update badge color class
        previewType.className = 'badge';
        let badgeClass = 'badge-update';
        if (note.type === 'Feature') badgeClass = 'badge-feature';
        else if (note.type === 'Issue') badgeClass = 'badge-issue';
        else if (note.type === 'Deprecation') badgeClass = 'badge-deprecation';
        else if (note.type === 'Breaking Change') badgeClass = 'badge-breaking';
        previewType.classList.add(badgeClass);

        previewText.textContent = note.text;

        // Auto-generate tweet message
        const autoDraft = generateAutoDraft(note);
        tweetTextarea.value = autoDraft;
        handleTweetTextareaInput();
        
        // Smooth scroll to composer on smaller screens
        if (window.innerWidth <= 1024) {
            document.querySelector('.composer-section').scrollIntoView({ behavior: 'smooth' });
        }
    }

    // Auto generate X tweet with safe character lengths
    function generateAutoDraft(note) {
        const typeEmoji = {
            'Feature': '🚀',
            'Issue': '⚠️',
            'Deprecation': '🛑',
            'Breaking Change': '💥',
            'Update': '📢'
        };

        const emoji = typeEmoji[note.type] || '📢';
        const header = `${emoji} BigQuery Release - ${note.type} (${note.date})\n\n`;
        const linkStr = `\n\nDocs: ${note.link}`;
        
        // Twitter counts any URL as 23 characters.
        // Let's compute text budget: 280 - header length - 23 (link URL weight) - 10 (spacing/dots)
        const charBudget = 280 - header.length - 23 - 10;
        
        let bodyText = note.text;
        if (bodyText.length > charBudget) {
            bodyText = bodyText.substring(0, charBudget - 3) + '...';
        }
        
        return `${header}${bodyText}${linkStr}`;
    }

    // Handle tweet editor character counting
    function handleTweetTextareaInput() {
        const text = tweetTextarea.value;
        
        // Twitter counts links as exactly 23 characters.
        // Let's replace any HTTP/HTTPS URL with 23 chars for accurate counting.
        const urlRegex = /https?:\/\/[^\s]+/g;
        let count = text.length;
        
        const urls = text.match(urlRegex) || [];
        urls.forEach(url => {
            count = count - url.length + 23;
        });

        charCount.textContent = count;
        
        // Progress bar width
        const pct = Math.min((count / 280) * 100, 100);
        charProgress.style.width = `${pct}%`;
        
        // Progress bar color coding
        charProgress.className = 'char-progress';
        if (count > 280) {
            charProgress.classList.add('danger');
            btnTweet.disabled = true;
        } else if (count >= 240) {
            charProgress.classList.add('warning');
            btnTweet.disabled = false;
        } else {
            btnTweet.disabled = text.trim() === '';
        }
        
        btnCopyTweet.disabled = text.trim() === '';
    }

    // Search Box Listener
    function handleSearchInput(e) {
        searchQuery = e.target.value;
        btnClearSearch.style.display = searchQuery ? 'block' : 'none';
        applyFiltersAndSearch();
    }

    // Clear Search Input
    function clearSearch() {
        searchInput.value = '';
        searchQuery = '';
        btnClearSearch.style.display = 'none';
        applyFiltersAndSearch();
    }

    // Reset all filter criteria
    function resetFilters() {
        clearSearch();
        activeFilter = 'all';
        const pills = filterPillsContainer.querySelectorAll('.pill');
        pills.forEach(p => p.classList.remove('active'));
        filterPillsContainer.querySelector('[data-type="all"]').classList.add('active');
        applyFiltersAndSearch();
    }

    // Open X Web Intent to post tweet
    function shareOnTwitter() {
        const text = tweetTextarea.value;
        if (!text || text.length === 0) return;
        
        const intentUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`;
        window.open(intentUrl, '_blank', 'noopener,noreferrer');
        showToast("Opened Twitter Share Intent!");
    }

    // Copy tweet content to clipboard
    function copyTweetToClipboard() {
        const text = tweetTextarea.value;
        if (!text) return;
        copyToClipboard(text, "Tweet text copied to clipboard!");
    }

    // General copy to clipboard utility
    function copyToClipboard(text, successMsg) {
        navigator.clipboard.writeText(text).then(() => {
            showToast(successMsg);
        }).catch(err => {
            console.error('Clipboard copy failed:', err);
            showToast('Copy failed. Please copy manually.', true);
        });
    }

    // Toast Alert Helper
    let toastTimeout;
    function showToast(message, isError = false) {
        clearTimeout(toastTimeout);
        
        toastMessage.textContent = message;
        
        // Theme color toast
        if (isError) {
            toast.style.borderColor = 'var(--accent-issue)';
            toastIcon.className = 'fa-solid fa-circle-exclamation';
            toastIcon.style.color = 'var(--accent-issue)';
        } else {
            toast.style.borderColor = 'var(--primary)';
            toastIcon.className = 'fa-solid fa-circle-check';
            toastIcon.style.color = 'var(--primary)';
        }

        toast.classList.remove('hidden');
        
        // Fade out transition after 3.5 seconds
        toastTimeout = setTimeout(() => {
            toast.classList.add('hidden');
        }, 3500);
    }
});
