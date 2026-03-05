"""module for importing maimai data"""
import requests
import json
import os

# 1: all song/chart data: https://dp4p6x0xfi5o9.cloudfront.net/maimai/data.json
# (ill just do like buddies plus bc its the best version ever)
# 2: filter response.songs for buddies plus songs only, upload them in the response to a json file in this directory
# 3: import the buddies plus maidata converts from astrodx, and find a way to link them (im thinking naming each directory by song and containing it with the maidata.txt, but that might be really bloated)
# Step 1: Fetch all song/chart data 
url = "https://dp4p6x0xfi5o9.cloudfront.net/maimai/data.json"
response = requests.get(url, timeout=10)
response.raise_for_status()
data = response.json()

buddies_plus_songs = [song for song in data['songs'] if "buddies plus" in song['version'].lower()]

output_file = os.path.join(os.path.dirname(__file__), "buddies_plus_songs.json")
with open(output_file, "w", encoding="utf-8") as f:
    json.dump(buddies_plus_songs, f, ensure_ascii=False, indent=4)
