from flask import Flask, render_template, jsonify
import requests
from bs4 import BeautifulSoup
import time

app = Flask(__name__)

# Simple in-memory cache
cache = {
    'itu_t': {},
    'itu_r': None,
    'last_updated': 0
}
CACHE_TIMEOUT = 3600  # 1 hour

ITU_T_YEARS = [2024, 2022, 2016, 2012, 2008, 2004, 2000]

def fetch_itu_t_resolutions(year):
    if year == 2024:
        url = "https://www.itu.int/pub/T-RES"
    else:
        url = f"https://www.itu.int/pub/publications.aspx?lang=en&parent=T-RES&version_date={year}"
    
    try:
        response = requests.get(url, timeout=10)
        if response.status_code != 200:
            return []
        
        soup = BeautifulSoup(response.text, 'html.parser')
        resolutions = []
        
        links = soup.find_all('a', href=True)
        for link in links:
            href = link['href'].strip()
            text = link.get_text(strip=True)
            # Match "Resolution X" or similar
            if 'Resolution' in text and 'publications.aspx' in href:
                if not any(r['text'] == text for r in resolutions):
                    # Relative to https://www.itu.int/pub/
                    full_href = f"https://www.itu.int/pub/{href}" if not href.startswith('http') else href
                    resolutions.append({'text': text, 'href': full_href})
        
        return resolutions
    except Exception as e:
        print(f"Error fetching ITU-T {year}: {e}")
        return []

def fetch_itu_r_resolutions():
    url = "https://www.itu.int/pub/R-RES"
    try:
        response = requests.get(url, timeout=10)
        if response.status_code != 200:
            return []
        
        soup = BeautifulSoup(response.text, 'html.parser')
        resolutions = []
        
        links = soup.find_all('a', href=True)
        for link in links:
            href = link['href'].strip()
            text = link.get_text(strip=True)
            if ('Res.' in text or 'Resolution' in text) and 'publications.aspx' in href:
                if not any(r['text'] == text for r in resolutions):
                    full_href = f"https://www.itu.int/pub/{href}" if not href.startswith('http') else href
                    resolutions.append({'text': text, 'href': full_href})
        
        return resolutions
    except Exception as e:
        print(f"Error fetching ITU-R: {e}")
        return []

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/resolutions/itu-t')
def get_itu_t():
    current_time = time.time()
    if current_time - cache['last_updated'] > CACHE_TIMEOUT or not cache['itu_t']:
        for year in ITU_T_YEARS:
            cache['itu_t'][year] = fetch_itu_t_resolutions(year)
        cache['last_updated'] = current_time
    return jsonify(cache['itu_t'])

@app.route('/api/resolutions/itu-r')
def get_itu_r():
    current_time = time.time()
    if current_time - cache['last_updated'] > CACHE_TIMEOUT or cache['itu_r'] is None:
        cache['itu_r'] = fetch_itu_r_resolutions()
        cache['last_updated'] = current_time
    return jsonify(cache['itu_r'])

if __name__ == '__main__':
    app.run(debug=True)
