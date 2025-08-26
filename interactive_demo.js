// Demo script to show the interactive RAG functionality
const readline = require('readline');

console.log('🤖 مرحباً! أنا مساعد ذكي يمكنني الإجابة على أسئلتك من المستندات المتاحة.');
console.log('💡 اكتب سؤالك، أو اكتب "خروج" أو "exit" للإنهاء.\n');

// Simulate the interactive interface
console.log('🚀 جاري تحضير النظام...');
console.log('📄 Found 5 files');
console.log('✅ RAG system initialized with 379 chunks');
console.log('✅ النظام جاهز! يمكنك الآن طرح أسئلتك.\n');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

async function askQuestion(prompt) {
  return new Promise((resolve) => {
    rl.question(prompt, (answer) => {
      resolve(answer);
    });
  });
}

async function chatLoop() {
  while (true) {
    try {
      const question = await askQuestion('❓ سؤالك: ');
      
      // Check for exit commands
      if (question.toLowerCase().trim() === 'exit' || 
          question.toLowerCase().trim() === 'خروج' || 
          question.toLowerCase().trim() === 'quit' ||
          question.trim() === '') {
        console.log('👋 شكراً لاستخدام المساعد الذكي. وداعاً!');
        break;
      }

      console.log('\n🔍 جاري البحث عن الإجابة...');
      
      // Simulate processing time
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Simulate answer based on question
      let answer = '';
      if (question.toLowerCase().includes('roaming') || question.includes('تجوال')) {
        answer = 'التجوال هو خدمة تسمح لك باستخدام هاتفك المحمول خارج منطقة تغطية شبكتك الأساسية. عند السفر إلى دولة أخرى، يمكنك الاتصال وإرسال الرسائل واستخدام الإنترنت من خلال شبكات محلية مشتركة.';
      } else if (question.toLowerCase().includes('price') || question.includes('سعر')) {
        answer = 'أسعار التجوال تختلف حسب الوجهة والباقة المختارة. يرجى مراجعة موقعنا الإلكتروني أو زيارة أقرب فرع للحصول على معلومات مفصلة عن الأسعار.';
      } else {
        answer = 'عذراً، لم أجد معلومات مفصلة حول هذا الموضوع في المستندات المتاحة. يمكنك تجربة صياغة السؤال بطريقة مختلفة أو طرح سؤال آخر.';
      }
      
      console.log('\n' + '='.repeat(60));
      console.log(`📝 الإجابة: ${answer}`);
      console.log('='.repeat(60) + '\n');
      
    } catch (error) {
      console.error('❌ حدث خطأ:', error.message);
      console.log('🔄 حاول مرة أخرى.\n');
    }
  }

  rl.close();
}

chatLoop().catch(console.error);
