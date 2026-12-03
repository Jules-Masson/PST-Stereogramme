document.addEventListener('DOMContentLoaded', function() {
    
    // Fonction générique pour gérer les carrousels
    function setupCarousel(carouselType) {
        const images = document.querySelectorAll(`.${carouselType}.carousel img`);
        const prevBtn = document.querySelector(`.carousel-btn.prev[data-carousel="${carouselType}"]`);
        const nextBtn = document.querySelector(`.carousel-btn.next[data-carousel="${carouselType}"]`);
        
        let currentIndex = 0;
        
        function showImage(index) {
            images.forEach(img => img.classList.remove('selected'));
            images[index].classList.add('selected');

            const uploadInput = document.getElementById(`${carouselType}-upload`);
            const filenameSpan = document.getElementById(`${carouselType}-filename`);
            const preview = document.getElementById(`${carouselType}-preview`);
            if (uploadInput) uploadInput.value = '';
            if (filenameSpan) filenameSpan.textContent = '';
            if (preview) {
                preview.src = '';
                preview.style.display = 'none';
            }
        }
        
        function nextImage() {
            currentIndex = (currentIndex + 1) % images.length;
            showImage(currentIndex);
        }
        
        function prevImage() {
            currentIndex = (currentIndex - 1 + images.length) % images.length;
            showImage(currentIndex);
        }
        
        nextBtn.addEventListener('click', nextImage);
        prevBtn.addEventListener('click', prevImage);
    }
    
    // Initialiser les deux carrousels
    setupCarousel('pattern');
    setupCarousel('mask');
    


function setupUpload(type) {
    const input = document.getElementById(`${type}-upload`);
    const filenameSpan = document.getElementById(`${type}-filename`);
    const preview = document.getElementById(`${type}-preview`);
    const carouselImages = document.querySelectorAll(`.${type}.carousel img`);

    input.addEventListener('change', function() {
        const file = input.files[0];
        if (!file) return;

        carouselImages.forEach(img => img.classList.remove('selected'));
        filenameSpan.textContent = `le fichier ${file.name} est sélectionnée`;

        const reader = new FileReader();
        reader.onload = function(e) {
            preview.src = e.target.result;
            preview.style.display = "block";
        };
        reader.readAsDataURL(file);
    });
}

setupUpload('pattern');
setupUpload('mask');
});