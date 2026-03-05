import os

def clean_converts_folder(base_path):
    for root, dirs, files in os.walk(base_path):
        for file in files:
            file_path = os.path.join(root, file)
            if file == "maidata.txt":
                continue
            if file.lower().endswith(('.png', '.jpg', '.jpeg', '.gif', '.bmp', '.mp4', '.avi', '.mov', '.mkv', '.wmv', '.ogg', 'mp3')):
                print(f"Deleting file: {file_path}")
                os.remove(file_path)


if __name__ == "__main__":
    converts_folder = "/maigraph/converts"
    if os.path.exists(converts_folder):
        clean_converts_folder(converts_folder)
    else:
        print(f"The folder {converts_folder} does not exist.")
