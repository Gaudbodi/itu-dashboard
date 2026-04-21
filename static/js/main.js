document.addEventListener('DOMContentLoaded', () => {
    const toggleBtn = document.getElementById('toggle-btn');
    const yearSection = document.getElementById('year-section');
    const yearGroups = document.getElementById('year-groups');
    const loader = document.getElementById('loader');
    const parallaxBg = document.getElementById('parallax-bg');
    const searchInput = document.getElementById('search-input');

    let currentType = 'itu-t';
    let dataCache = {
        'itu-t': null,
        'itu-r': null
    };

    // Search Logic
    searchInput.addEventListener('input', (e) => {
        const query = e.target.value.toLowerCase().trim();
        if (dataCache[currentType]) {
            filterAndRender(query);
        }
    });

    function filterAndRender(query) {
        if (!query) {
            renderData(currentType, dataCache[currentType]);
            return;
        }

        let filteredData;
        if (currentType === 'itu-t') {
            filteredData = {};
            Object.keys(dataCache['itu-t']).forEach(year => {
                const filtered = dataCache['itu-t'][year].filter(res => 
                    res.text.toLowerCase().includes(query)
                );
                if (filtered.length > 0) {
                    filteredData[year] = filtered;
                }
            });
        } else {
            filteredData = dataCache['itu-r'].filter(res => 
                res.text.toLowerCase().includes(query)
            );
        }

        renderData(currentType, filteredData, true);
    }

    // Parallax Effect
    window.addEventListener('scroll', () => {
        const scrolled = window.pageYOffset;
        parallaxBg.style.transform = `translateY(${scrolled * 0.3}px)`;
    });

    // Toggle Logic
    toggleBtn.addEventListener('click', () => {
        toggleBtn.classList.toggle('switched');
        currentType = toggleBtn.classList.contains('switched') ? 'itu-r' : 'itu-t';
        
        // Reset search on toggle
        searchInput.value = '';

        // Update labels
        document.querySelectorAll('.toggle-label').forEach(label => {
            label.classList.toggle('active', label.dataset.type === currentType);
        });

        loadData(currentType);
    });

    async function loadData(type) {
        yearSection.classList.add('hidden');
        loader.classList.remove('hidden');

        if (!dataCache[type]) {
            try {
                const response = await fetch(`/api/resolutions/${type}`);
                dataCache[type] = await response.json();
            } catch (error) {
                console.error('Error fetching data:', error);
                yearGroups.innerHTML = '<p class="error">Failed to load resolutions. Please try again later.</p>';
                loader.classList.add('hidden');
                yearSection.classList.remove('hidden');
                return;
            }
        }

        renderData(type, dataCache[type]);
    }

    function renderData(type, data, isFiltered = false) {
        yearGroups.innerHTML = '';
        
        const keys = Object.keys(data);
        if (keys.length === 0) {
            yearGroups.innerHTML = '<div class="glass-card"><p style="color: white; text-align: center;">No resolutions found matching your search.</p></div>';
            loader.classList.add('hidden');
            yearSection.classList.remove('hidden');
            return;
        }

        if (type === 'itu-t') {
            const years = keys.sort((a, b) => b - a);
            const grid = document.createElement('div');
            grid.className = 'year-grid';
            
            years.forEach(year => {
                const yearCard = document.createElement('div');
                yearCard.className = 'year-card glass-card';
                
                const resCount = data[year].length;
                yearCard.innerHTML = `
                    <h3>Year ${year}</h3>
                    <p style="color: rgba(255,255,255,0.6); font-size: 0.8rem; margin-bottom: 1rem; font-weight: 600;">${resCount} Resolutions ${isFiltered ? 'matched' : 'found'}</p>
                    <div class="res-list">
                        ${data[year].map(res => `
                            <a href="${res.href}" target="_blank" class="res-btn" title="${res.text}">
                                ${res.text}
                            </a>
                        `).join('')}
                    </div>
                `;
                grid.appendChild(yearCard);
            });
            yearGroups.appendChild(grid);
        } else {
            // ITU-R
            const card = document.createElement('div');
            card.className = 'glass-card';
            card.innerHTML = `
                <h3>ITU-R Active Resolutions</h3>
                <p style="color: rgba(255,255,255,0.6); font-size: 0.8rem; margin-bottom: 1rem; font-weight: 600;">${data.length} Resolutions ${isFiltered ? 'matched' : 'found'}</p>
                <div class="year-grid">
                    <div class="res-list" style="max-height: 600px; grid-column: 1 / -1;">
                        ${data.map(res => `
                            <a href="${res.href}" target="_blank" class="res-btn">
                                ${res.text}
                            </a>
                        `).join('')}
                    </div>
                </div>
            `;
            yearGroups.appendChild(card);
        }

        loader.classList.add('hidden');
        yearSection.classList.remove('hidden');
    }

    // Initial load
    loadData('itu-t');
});
