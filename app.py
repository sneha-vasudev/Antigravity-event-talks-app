import time
import urllib.request
import xml.etree.ElementTree as ET
from bs4 import BeautifulSoup
from flask import Flask, jsonify, render_template, request

app = Flask(__name__)

FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"
cache = {
    "data": None,
    "last_fetched": 0
}
# Cache for 10 minutes (600 seconds)
CACHE_DURATION = 600

def parse_feed_content(html_content):
    if not html_content:
        return []
    soup = BeautifulSoup(html_content, 'html.parser')
    h3_tags = soup.find_all('h3')
    
    if not h3_tags:
        # No h3 tags, treat the whole content as one general update
        text_content = soup.get_text().strip()
        return [{
            'type': 'Update',
            'html': str(soup),
            'text': text_content
        }]
        
    updates = []
    current_type = "Update"
    current_html = []
    
    for element in soup.children:
        # Skip empty strings or whitespace-only NavigableStrings
        if isinstance(element, str) and not element.strip():
            continue
            
        if getattr(element, 'name', None) == 'h3':
            # Store previous update if it had content
            if current_html:
                html_str = ''.join(str(e) for e in current_html).strip()
                if html_str:
                    text_str = BeautifulSoup(html_str, 'html.parser').get_text().strip()
                    updates.append({
                        'type': current_type,
                        'html': html_str,
                        'text': text_str
                    })
            current_type = element.get_text().strip()
            current_html = []
        else:
            current_html.append(element)
            
    # Add final update
    if current_html:
        html_str = ''.join(str(e) for e in current_html).strip()
        if html_str:
            text_str = BeautifulSoup(html_str, 'html.parser').get_text().strip()
            updates.append({
                'type': current_type,
                'html': html_str,
                'text': text_str
            })
            
    return updates

def fetch_and_parse_notes(force=False):
    now = time.time()
    if not force and cache["data"] and (now - cache["last_fetched"] < CACHE_DURATION):
        return cache["data"]
        
    try:
        req = urllib.request.Request(
            FEED_URL, 
            headers={'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'}
        )
        with urllib.request.urlopen(req, timeout=15) as response:
            content = response.read()
            
        root = ET.fromstring(content)
        ns = {'atom': 'http://www.w3.org/2005/Atom'}
        entries = root.findall('atom:entry', ns)
        
        all_updates = []
        for entry in entries:
            entry_title = entry.find('atom:title', ns)
            entry_content = entry.find('atom:content', ns)
            entry_link = entry.find('atom:link', ns)
            entry_updated = entry.find('atom:updated', ns)
            entry_id = entry.find('atom:id', ns)
            
            date_str = entry_title.text if entry_title is not None else "Unknown Date"
            link_href = entry_link.attrib.get('href', '') if entry_link is not None else ''
            updated_str = entry_updated.text if entry_updated is not None else ''
            raw_id = entry_id.text if entry_id is not None else ''
            
            # Format unique ID
            raw_id_part = raw_id.split('#')[-1] if '#' in raw_id else raw_id.split('/')[-1]
            
            html_content = entry_content.text if entry_content is not None else ""
            parsed = parse_feed_content(html_content)
            
            for idx, item in enumerate(parsed):
                update_id = f"{raw_id_part}_{idx}"
                all_updates.append({
                    'id': update_id,
                    'date': date_str,
                    'updated': updated_str,
                    'link': link_href,
                    'type': item['type'],
                    'html': item['html'],
                    'text': item['text']
                })
                
        cache["data"] = all_updates
        cache["last_fetched"] = now
        return all_updates
    except Exception as e:
        # Fallback to cache if available
        if cache["data"]:
            return cache["data"]
        raise e

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/release-notes')
def get_release_notes():
    force_refresh = request.args.get('refresh', 'false').lower() == 'true'
    try:
        notes = fetch_and_parse_notes(force=force_refresh)
        return jsonify({
            'success': True,
            'notes': notes,
            'last_updated': cache['last_fetched']
        })
    except Exception as e:
        import traceback
        traceback.print_exc()
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

if __name__ == '__main__':
    app.run(debug=True, port=5000)
