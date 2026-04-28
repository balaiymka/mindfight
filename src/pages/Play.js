import React, { useMemo, useState } from 'react';
import Button from '../components/Button';
import Card from '../components/Card';

function Play({ currentAccount, quizzes, onComplete }) {
  const [selectedCategory, setSelectedCategory] = useState('');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [selectedOption, setSelectedOption] = useState('');
  const [finished, setFinished] = useState(false);
  const [savingResult, setSavingResult] = useState(false);

  const categories = useMemo(() => {
    const grouped = quizzes.reduce((acc, quiz) => {
      const key = quiz.category || 'Жалпы';
      acc[key] = (acc[key] || 0) + 1;
      return acc;
    }, {});

    return Object.entries(grouped).map(([name, count]) => ({ name, count }));
  }, [quizzes]);

  const filteredQuizzes = useMemo(
    () => quizzes.filter((quiz) => (quiz.category || 'Жалпы') === selectedCategory),
    [quizzes, selectedCategory]
  );

  const currentQuestion = filteredQuizzes[currentIndex];

  const handleSelectCategory = (category) => {
    setSelectedCategory(category);
    setCurrentIndex(0);
    setScore(0);
    setSelectedOption('');
    setFinished(false);
  };

  const handleNext = async () => {
    const nextScore =
      selectedOption === currentQuestion.correctAnswer ? score + 1 : score;

    if (selectedOption === currentQuestion.correctAnswer) {
      setScore((prev) => prev + 1);
    }

    if (currentIndex === filteredQuizzes.length - 1) {
      setFinished(true);
      setSavingResult(true);
      try {
        await onComplete({
          score: nextScore,
          total: filteredQuizzes.length,
          category: selectedCategory,
        });
      } finally {
        setSavingResult(false);
      }
      return;
    }

    setCurrentIndex((prev) => prev + 1);
    setSelectedOption('');
  };

  const restartCurrentCategory = () => {
    setCurrentIndex(0);
    setScore(0);
    setSelectedOption('');
    setFinished(false);
  };

  const resetCategory = () => {
    setSelectedCategory('');
    setCurrentIndex(0);
    setScore(0);
    setSelectedOption('');
    setFinished(false);
  };

  return (
    <div className="page-grid">
      <Card eyebrow="Ойын бөлімі" title={`Қош келдіңіз, ${currentAccount.name}`}>
        <p className="lead-text">
          Бұл бөлім тек жүйеге кірген пайдаланушылар үшін ашық. Алдымен категория таңдаңыз,
          содан кейін сол бөлімнің сұрақтары бойынша quiz басталады.
        </p>
      </Card>

      {!selectedCategory ? (
        <Card eyebrow="Категориялар" title="Ойнау үшін бөлім таңдаңыз">
          <div className="category-grid">
            {categories.map((category) => (
              <button
                key={category.name}
                type="button"
                className="category-card"
                onClick={() => handleSelectCategory(category.name)}
              >
                {category.name}
                <span>{category.count} сұрақ</span>
              </button>
            ))}
          </div>
        </Card>
      ) : !finished ? (
        <Card
          eyebrow={`${selectedCategory} • Сұрақ ${currentIndex + 1} / ${filteredQuizzes.length}`}
          title={currentQuestion.questionText}
        >
          <div className="options-buttons">
            {currentQuestion.options.map((option) => (
              <button
                key={option}
                type="button"
                className={`option-card ${selectedOption === option ? 'option-card-active' : ''}`}
                onClick={() => setSelectedOption(option)}
              >
                {option}
              </button>
            ))}
          </div>
          <div className="hero-actions">
            <Button type="button" variant="ghost" onClick={resetCategory}>
              Басқа категория
            </Button>
            <Button type="button" onClick={handleNext} disabled={!selectedOption}>
              {currentIndex === filteredQuizzes.length - 1 ? 'Ойынды аяқтау' : 'Келесі сұрақ'}
            </Button>
          </div>
        </Card>
      ) : (
        <Card eyebrow="Нәтиже" title="Ойын аяқталды">
          <p className="lead-text">
            Сіз `{selectedCategory}` категориясы бойынша {score} / {filteredQuizzes.length}
            нәтиже көрсеттіңіз.
          </p>
          <p className="form-message">
            {savingResult
              ? 'Нәтиже базаға сақталуда...'
              : 'Нәтиже сіздің жеке кабинет статистикаңызға сақталды.'}
          </p>
          <div className="hero-actions">
            <Button type="button" onClick={restartCurrentCategory}>
              Қайта ойнау
            </Button>
            <Button type="button" variant="ghost" onClick={resetCategory}>
              Басқа категория таңдау
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
}

export default Play;
