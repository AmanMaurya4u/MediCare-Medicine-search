/**
 * MediCare Prescription Upload Demonstration Module
 * Purely client-side UI demonstration.
 * Strictly DOES NOT store files in LocalStorage or upload to any server.
 */
window.MediCarePrescription = (function ($) {
  if (!$('#prescriptionDropzone').length) {
    return {};
  }

  const ALLOWED_EXTENSIONS = ['jpg', 'jpeg', 'png', 'pdf'];
  const MAX_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
  let selectedFile = null;
  let previewObjectUrl = null;

  function formatBytes(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  }

  function clearSelectedFile() {
    if (previewObjectUrl) {
      URL.revokeObjectURL(previewObjectUrl);
      previewObjectUrl = null;
    }
    selectedFile = null;
    $('#prescriptionFileInput').val('');
    $('#prescriptionPreviewCard').hide();
    $('#prescriptionError').hide().text('');
    $('#prescriptionStatusBanner').hide();
    $('#simulateUploadBtn').prop('disabled', true);
  }

  function validateAndPreviewFile(file) {
    const $err = $('#prescriptionError');
    $err.hide().text('');
    $('#prescriptionStatusBanner').hide();

    if (!file) return;

    const ext = (file.name.split('.').pop() || '').toLowerCase();
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
      clearSelectedFile();
      $err.text('Unsupported file type. Please choose a JPG, JPEG, PNG, or PDF file.').show();
      return;
    }

    if (file.size > MAX_SIZE_BYTES || file.size === 0) {
      clearSelectedFile();
      $err.text('File size must be greater than 0 bytes and under 5 MB.').show();
      return;
    }

    if (previewObjectUrl) {
      URL.revokeObjectURL(previewObjectUrl);
      previewObjectUrl = null;
    }

    selectedFile = file;
    $('#previewFileName').text(file.name);
    $('#previewFileMeta').text(`${ext.toUpperCase()} • ${formatBytes(file.size)}`);

    const $thumb = $('#previewThumb');
    $thumb.empty();
    if (ext === 'pdf') {
      $thumb.html('<span class="badge badge-blue">PDF Document (In-Memory Demo)</span>');
    } else {
      previewObjectUrl = URL.createObjectURL(file);
      $thumb.html(
        `<img src="${previewObjectUrl}" alt="Selected sample document preview" style="max-height:160px;border-radius:8px;border:1px solid var(--color-border);" />`
      );
    }

    $('#prescriptionPreviewCard').show();
    $('#simulateUploadBtn').prop('disabled', false);
  }

  function simulateUpload() {
    if (!selectedFile) return;
    const $btn = $('#simulateUploadBtn');
    const $status = $('#prescriptionStatusBanner');

    $btn.prop('disabled', true).text('Simulating Demo Preview...');
    setTimeout(function () {
      $btn.prop('disabled', false).text('Simulate Demo Submission');
      $status
        .html(
          `<div>
             <strong>Simulated Upload Confirmation (Demo Only):</strong>
             <div>Sample file <code>${window.MediCareStorage.escapeHtml(selectedFile.name)}</code> was validated in your browser memory. No medical verification was performed and nothing was saved to LocalStorage or sent to a server.</div>
           </div>`
        )
        .show();
      window.MediCareApp.showToast('Simulated prescription interface check completed.', 'success');
    }, 650);
  }

  $(function () {
    const $dropzone = $('#prescriptionDropzone');
    const $input = $('#prescriptionFileInput');

    $('#chooseFileBtn').on('click', function () {
      $input.trigger('click');
    });

    $input.on('change', function (e) {
      const file = e.target.files && e.target.files[0];
      validateAndPreviewFile(file);
    });

    $dropzone.on('dragover dragenter', function (e) {
      e.preventDefault();
      e.stopPropagation();
      $dropzone.addClass('is-dragover');
    });

    $dropzone.on('dragleave dragend drop', function (e) {
      e.preventDefault();
      e.stopPropagation();
      $dropzone.removeClass('is-dragover');
    });

    $dropzone.on('drop', function (e) {
      const dt = e.originalEvent ? e.originalEvent.dataTransfer : e.dataTransfer;
      const file = dt && dt.files && dt.files[0];
      validateAndPreviewFile(file);
    });

    $('#removeFileBtn').on('click', clearSelectedFile);
    $('#simulateUploadBtn').on('click', simulateUpload);
  });

  return {};
})(window.jQuery);
